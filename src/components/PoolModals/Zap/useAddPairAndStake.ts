import { useCallback, useMemo } from 'react'
import { Contract, Interface, MaxUint256, TransactionResponse, formatUnits } from 'ethers'
import type { Currency } from '@pancakeswap/sdk'
import { Token } from '@pancakeswap/sdk'
import { abi as IUniswapV2PairABI } from '@uniswap/v2-core/build/IUniswapV2Pair.json'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import useTransactionDeadline from 'hooks/useTransactionDeadline'
import { useMultipleContractSingleData } from 'state/multicall/hooks'
import { useTransactionAdder } from 'state/transactions/hooks'
import { useUserSlippageTolerance } from 'state/user/hooks'
import ERC20_ABI from 'config/abi/erc20.json'
import { ROUTER_ADDRESS } from 'config/constants'
import { getRouterContract, getSigner } from 'utils'
import { ZapTarget } from './useZapTarget'
import { applySlippage, sendWithGasMargin } from './useZapIntoLp'

const PAIR_INTERFACE = new Interface(IUniswapV2PairABI)

export type PairStepId = 'approve-a' | 'approve-b' | 'add-liquidity' | 'stake'

export interface PairStep {
  id: PairStepId
  label: string
}

export interface PairPlan {
  /** The pair's token A, or BNB when token A is WBNB and the user pays in BNB. */
  currencyA: Currency
  /** The pair's token B, or BNB when token B is WBNB and the user pays in BNB. */
  currencyB: Currency
  amountA: bigint
  amountB: bigint
}

/** The transactions adding both tokens will send, in order, so the modal can list them up front. */
export const getPairSteps = (currencyA: Currency, currencyB: Currency, lpSymbol: string): PairStep[] => {
  const steps: PairStep[] = []
  if (!currencyA.isNative) steps.push({ id: 'approve-a', label: `Approve ${currencyA.symbol}` })
  if (!currencyB.isNative) steps.push({ id: 'approve-b', label: `Approve ${currencyB.symbol}` })
  steps.push({ id: 'add-liquidity', label: `Add ${currencyA.symbol}-${currencyB.symbol} liquidity` })
  steps.push({ id: 'stake', label: `Stake ${lpSymbol}` })
  return steps
}

export interface PairReserves {
  reserveA: bigint
  reserveB: bigint
  totalSupply: bigint
}

/** Reads the pool's LP reserves (oriented to the target's token A and B) and total supply. */
export const usePairReserves = (target: ZapTarget): PairReserves | undefined => {
  const addresses = useMemo(() => [target.lpAddress], [target.lpAddress])
  const [reservesResult] = useMultipleContractSingleData(addresses, PAIR_INTERFACE, 'getReserves')
  const [supplyResult] = useMultipleContractSingleData(addresses, PAIR_INTERFACE, 'totalSupply')
  const reserves = reservesResult?.result
  const supply = supplyResult?.result

  return useMemo(() => {
    if (!reserves || !supply) return undefined
    const reserve0 = BigInt(reserves[0].toString())
    const reserve1 = BigInt(reserves[1].toString())
    const aIsToken0 = target.tokenA.sortsBefore(target.tokenB)
    return {
      reserveA: aIsToken0 ? reserve0 : reserve1,
      reserveB: aIsToken0 ? reserve1 : reserve0,
      totalSupply: BigInt(supply[0].toString()),
    }
  }, [reserves, supply, target.tokenA, target.tokenB])
}

/** The LP amount `addLiquidity` would mint for these amounts at the given reserves (0 when unknown). */
export const estimateMintedLp = (reserves: PairReserves | undefined, amountA: bigint, amountB: bigint): bigint => {
  if (!reserves || reserves.reserveA === 0n || reserves.reserveB === 0n || reserves.totalSupply === 0n) return 0n
  const fromA = (amountA * reserves.totalSupply) / reserves.reserveA
  const fromB = (amountB * reserves.totalSupply) / reserves.reserveB
  return fromA < fromB ? fromA : fromB
}

/**
 * Adds liquidity with both of the pair's tokens (either side may be BNB for a WBNB pair) and stakes
 * the minted LP: approve each ERC-20 side the router lacks an allowance for, add liquidity, then hand
 * the minted LP amount to `onStake`. The router takes the amounts at the pair's current ratio; what it
 * does not use stays in the wallet.
 */
const useAddPairAndStake = (target: ZapTarget | undefined, onStake: (amount: string) => Promise<void> | void) => {
  const { account, chainId, library } = useActiveWeb3React()
  const deadline = useTransactionDeadline()
  const [allowedSlippage] = useUserSlippageTolerance()
  const addTransaction = useTransactionAdder()

  return useCallback(
    async (plan: PairPlan, onStepStart: (step: PairStepId) => void): Promise<string> => {
      if (!target || !account || !chainId || !library || !deadline) {
        throw new Error('Connect your wallet to add liquidity')
      }
      const { currencyA, currencyB, amountA, amountB } = plan
      if (amountA <= 0n || amountB <= 0n) throw new Error('Enter an amount for both tokens')
      const { tokenA, tokenB, lpAddress } = target
      const signer = await getSigner(library, account)
      const router = await getRouterContract(chainId, library, account)
      const erc20 = (address: string) => new Contract(address, ERC20_ABI, signer)
      const balanceOf = async (address: string): Promise<bigint> => erc20(address).balanceOf(account)

      const ensureAllowance = async (step: PairStepId, token: Token, amount: bigint) => {
        onStepStart(step)
        const contract = erc20(token.address)
        const allowance: bigint = await contract.allowance(account, ROUTER_ADDRESS)
        if (allowance >= amount) return
        const response = await sendWithGasMargin(contract, 'approve', [ROUTER_ADDRESS, MaxUint256])
        addTransaction(response, {
          summary: `Approve ${token.symbol}`,
          approval: { tokenAddress: token.address, spender: ROUTER_ADDRESS },
        })
        await response.wait()
      }

      if (!currencyA.isNative) await ensureAllowance('approve-a', tokenA, amountA)
      if (!currencyB.isNative) await ensureAllowance('approve-b', tokenB, amountB)

      const minA = applySlippage(amountA, allowedSlippage)
      const minB = applySlippage(amountB, allowedSlippage)

      onStepStart('add-liquidity')
      const lpBefore = await balanceOf(lpAddress)
      let response: TransactionResponse
      if (currencyA.isNative || currencyB.isNative) {
        const [token, tokenAmount, tokenMin, bnbAmount, bnbMin] = currencyA.isNative
          ? [tokenB, amountB, minB, amountA, minA]
          : [tokenA, amountA, minA, amountB, minB]
        response = await sendWithGasMargin(
          router,
          'addLiquidityETH',
          [token.address, tokenAmount, tokenMin, bnbMin, account, deadline],
          bnbAmount,
        )
      } else {
        response = await sendWithGasMargin(router, 'addLiquidity', [
          tokenA.address,
          tokenB.address,
          amountA,
          amountB,
          minA,
          minB,
          account,
          deadline,
        ])
      }
      addTransaction(response, {
        summary: `Add ${formatUnits(amountA, currencyA.decimals)} ${currencyA.symbol} and ${formatUnits(
          amountB,
          currencyB.decimals,
        )} ${currencyB.symbol}`,
      })
      await response.wait()
      const minted = (await balanceOf(lpAddress)) - lpBefore
      if (minted <= 0n) throw new Error('No LP tokens were received')

      onStepStart('stake')
      const lpAmount = formatUnits(minted, 18)
      await onStake(lpAmount)
      return lpAmount
    },
    [target, account, chainId, library, deadline, allowedSlippage, addTransaction, onStake],
  )
}

export default useAddPairAndStake
