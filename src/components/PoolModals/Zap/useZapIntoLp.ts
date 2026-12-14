import { useCallback, useEffect, useState } from 'react'
import { Contract, MaxUint256, TransactionResponse, formatUnits } from 'ethers'
import type { Currency } from '@pancakeswap/sdk'
import { CurrencyAmount, Token, Trade, TradeType } from '@pancakeswap/sdk'
import { abi as IUniswapV2PairABI } from '@uniswap/v2-core/build/IUniswapV2Pair.json'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import useTransactionDeadline from 'hooks/useTransactionDeadline'
import { useTransactionAdder } from 'state/transactions/hooks'
import { useUserSlippageTolerance } from 'state/user/hooks'
import ERC20_ABI from 'config/abi/erc20.json'
import { BIPS_BASE, ROUTER_ADDRESS } from 'config/constants'
import { calculateGasMargin, getRouterContract, getSigner } from 'utils'
import { simpleRpcProvider } from 'utils/providers'
import { ZapTarget } from './useZapTarget'

const FACTORY_ABI = ['function getPair(address tokenA, address tokenB) view returns (address pair)']

export type ZapStepId = 'approve-input' | 'swap-a' | 'swap-b' | 'approve-a' | 'approve-b' | 'add-liquidity' | 'stake'

export interface ZapStep {
  id: ZapStepId
  label: string
}

export interface ZapPlan {
  input: Currency
  amountIn: CurrencyAmount<Currency>
  /** Raw input amount routed to each side; the side equal to the input keeps its half as is. */
  halfA: bigint
  halfB: bigint
  /** `null` when the input already is (or wraps to) that side's token. */
  tradeA: Trade<Currency, Currency, TradeType> | null
  tradeB: Trade<Currency, Currency, TradeType> | null
}

/** Whether the input currency is (or wraps to) the given pair token. */
export const isSameToken = (currency: Currency | undefined, token: Token): boolean =>
  Boolean(currency && (currency.isNative ? currency.wrapped.equals(token) : (currency as Token).equals(token)))

/** The transactions a zap will send, in order, so the modal can list them before the user confirms. */
export const getZapSteps = (plan: Pick<ZapPlan, 'input'>, target: ZapTarget, lpSymbol: string): ZapStep[] => {
  const { input } = plan
  const { tokenA, tokenB } = target
  const aIsInput = isSameToken(input, tokenA)
  const bIsInput = isSameToken(input, tokenB)
  const steps: ZapStep[] = []
  if (!input.isNative) steps.push({ id: 'approve-input', label: `Approve ${input.symbol}` })
  if (!aIsInput) steps.push({ id: 'swap-a', label: `Swap ${input.symbol} for ${tokenA.symbol}` })
  if (!bIsInput) steps.push({ id: 'swap-b', label: `Swap ${input.symbol} for ${tokenB.symbol}` })
  // A side that is the input was approved (or is native BNB) already.
  if (!aIsInput) steps.push({ id: 'approve-a', label: `Approve ${tokenA.symbol}` })
  if (!bIsInput) steps.push({ id: 'approve-b', label: `Approve ${tokenB.symbol}` })
  steps.push({ id: 'add-liquidity', label: `Add ${tokenA.symbol}-${tokenB.symbol} liquidity` })
  steps.push({ id: 'stake', label: `Stake ${lpSymbol}` })
  return steps
}

export enum ZapRouteState {
  LOADING,
  VALID,
  INVALID,
}

/**
 * Checks that the swap router's factory pair for the two tokens is the pool's LP token, so liquidity
 * added through the router mints the token the pool stakes.
 */
export const useZapRouteState = (target?: ZapTarget): ZapRouteState => {
  const [state, setState] = useState(ZapRouteState.LOADING)

  useEffect(() => {
    if (!target) {
      setState(ZapRouteState.INVALID)
      return undefined
    }
    let cancelled = false
    setState(ZapRouteState.LOADING)
    const check = async () => {
      try {
        const router = new Contract(ROUTER_ADDRESS, ['function factory() view returns (address)'], simpleRpcProvider)
        const factoryAddress: string = await router.factory()
        const factory = new Contract(factoryAddress, FACTORY_ABI, simpleRpcProvider)
        const pairAddress: string = await factory.getPair(target.tokenA.address, target.tokenB.address)
        if (!cancelled) {
          setState(
            pairAddress.toLowerCase() === target.lpAddress.toLowerCase() ? ZapRouteState.VALID : ZapRouteState.INVALID,
          )
        }
      } catch (error) {
        console.error('Failed to check the zap route', error)
        if (!cancelled) setState(ZapRouteState.INVALID)
      }
    }
    void check()
    return () => {
      cancelled = true
    }
  }, [target])

  return state
}

export const applySlippage = (amount: bigint, slippageBips: number): bigint =>
  (amount * (BIPS_BASE - BigInt(slippageBips))) / BIPS_BASE

export const sendWithGasMargin = async (
  contract: Contract,
  method: string,
  args: unknown[],
  value?: bigint,
): Promise<TransactionResponse> => {
  const options = value && value > 0n ? { value } : {}
  const gasEstimate: bigint = await contract[method].estimateGas(...args, options)
  return contract[method](...args, { ...options, gasLimit: calculateGasMargin(gasEstimate) })
}

/**
 * Converts any token (or BNB) into the pool's LP token and stakes it:
 * approve the input, swap half of it into each side of the pair, add liquidity with what the swaps
 * returned, then hand the minted LP amount to `onStake`. Each transaction is awaited before the next
 * is sent; any leftover dust from the pair ratio stays in the wallet.
 */
const useZapIntoLp = (target: ZapTarget | undefined, onStake: (amount: string) => Promise<void> | void) => {
  const { account, chainId, library } = useActiveWeb3React()
  const deadline = useTransactionDeadline()
  const [allowedSlippage] = useUserSlippageTolerance()
  const addTransaction = useTransactionAdder()

  return useCallback(
    async (plan: ZapPlan, onStepStart: (step: ZapStepId) => void): Promise<string> => {
      if (!target || !account || !chainId || !library || !deadline) {
        throw new Error('Connect your wallet to convert tokens')
      }
      const { input, amountIn, halfA, halfB, tradeA, tradeB } = plan
      const { tokenA, tokenB, lpAddress } = target
      const signer = await getSigner(library, account)
      const router = await getRouterContract(chainId, library, account)
      const erc20 = (address: string) => new Contract(address, ERC20_ABI, signer)
      const balanceOf = async (address: string): Promise<bigint> => erc20(address).balanceOf(account)

      const ensureAllowance = async (step: ZapStepId, token: Token, amount: bigint) => {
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

      const swap = async (step: ZapStepId, trade: Trade<Currency, Currency, TradeType>, amount: bigint) => {
        onStepStart(step)
        // Re-quote on chain right before sending: an earlier swap in this zap may have moved the route's price.
        const path = trade.route.path.map((token) => token.address)
        const amounts: bigint[] = await router.getAmountsOut(amount, path)
        const amountOutMin = applySlippage(amounts[amounts.length - 1], allowedSlippage)
        const value = input.isNative ? amount : undefined
        const [plain, feeOnTransfer, args] = input.isNative
          ? [
              'swapExactETHForTokens',
              'swapExactETHForTokensSupportingFeeOnTransferTokens',
              [amountOutMin, path, account, deadline],
            ]
          : [
              'swapExactTokensForTokens',
              'swapExactTokensForTokensSupportingFeeOnTransferTokens',
              [amount, amountOutMin, path, account, deadline],
            ]
        // Use the plain swap when it estimates, else the fee-on-transfer variant for taxed tokens.
        const options = value ? { value } : {}
        let method = plain
        let gasEstimate: bigint
        try {
          gasEstimate = await router[plain].estimateGas(...args, options)
        } catch {
          method = feeOnTransfer
          gasEstimate = await router[feeOnTransfer].estimateGas(...args, options)
        }
        const response: TransactionResponse = await router[method](...args, {
          ...options,
          gasLimit: calculateGasMargin(gasEstimate),
        })
        addTransaction(response, {
          summary: `Swap ${formatUnits(amount, input.decimals)} ${input.symbol} for ${trade.outputAmount.currency.symbol}`,
        })
        await response.wait()
      }

      const aIsInput = isSameToken(input, tokenA)
      const bIsInput = isSameToken(input, tokenB)

      if (!input.isNative) {
        await ensureAllowance('approve-input', input as Token, amountIn.quotient)
      }

      // Balance deltas measure what the swaps really returned (taxed tokens, slippage).
      const [beforeA, beforeB] = await Promise.all([
        aIsInput ? Promise.resolve(0n) : balanceOf(tokenA.address),
        bIsInput ? Promise.resolve(0n) : balanceOf(tokenB.address),
      ])
      if (!aIsInput) {
        if (!tradeA) throw new Error(`No route to swap ${input.symbol} for ${tokenA.symbol}`)
        await swap('swap-a', tradeA, halfA)
      }
      if (!bIsInput) {
        if (!tradeB) throw new Error(`No route to swap ${input.symbol} for ${tokenB.symbol}`)
        await swap('swap-b', tradeB, halfB)
      }
      const [afterA, afterB] = await Promise.all([
        aIsInput ? Promise.resolve(0n) : balanceOf(tokenA.address),
        bIsInput ? Promise.resolve(0n) : balanceOf(tokenB.address),
      ])
      const heldA = aIsInput ? halfA : afterA - beforeA
      const heldB = bIsInput ? halfB : afterB - beforeB
      if (heldA <= 0n || heldB <= 0n) throw new Error('The swaps returned nothing to add as liquidity')

      // Size the deposit to the pair's current ratio, which the swaps above have just moved.
      const pair = new Contract(lpAddress, IUniswapV2PairABI, signer)
      const [[reserve0, reserve1], token0]: [[bigint, bigint], string] = await Promise.all([
        pair.getReserves(),
        pair.token0(),
      ])
      const aIsToken0 = token0.toLowerCase() === tokenA.address.toLowerCase()
      const reserveA: bigint = aIsToken0 ? reserve0 : reserve1
      const reserveB: bigint = aIsToken0 ? reserve1 : reserve0
      let amountA = heldA
      let amountB = heldB
      if (reserveA > 0n && reserveB > 0n) {
        const optimalB = (heldA * reserveB) / reserveA
        if (optimalB <= heldB) {
          amountB = optimalB
        } else {
          amountA = (heldB * reserveA) / reserveB
        }
      }
      const minA = applySlippage(amountA, allowedSlippage)
      const minB = applySlippage(amountB, allowedSlippage)

      // With BNB in, the WBNB side stays native and goes through addLiquidityETH.
      const nativeSide = input.isNative ? (aIsInput ? 'a' : bIsInput ? 'b' : null) : null
      // A side that is the input was approved in the first step (or is native BNB).
      if (!aIsInput) await ensureAllowance('approve-a', tokenA, amountA)
      if (!bIsInput) await ensureAllowance('approve-b', tokenB, amountB)

      onStepStart('add-liquidity')
      const lpBefore = await balanceOf(lpAddress)
      let response: TransactionResponse
      if (nativeSide) {
        const [token, tokenAmount, tokenMin, bnbAmount, bnbMin] =
          nativeSide === 'a' ? [tokenB, amountB, minB, amountA, minA] : [tokenA, amountA, minA, amountB, minB]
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
        summary: `Add ${formatUnits(amountA, tokenA.decimals)} ${tokenA.symbol} and ${formatUnits(
          amountB,
          tokenB.decimals,
        )} ${tokenB.symbol}`,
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

export default useZapIntoLp
