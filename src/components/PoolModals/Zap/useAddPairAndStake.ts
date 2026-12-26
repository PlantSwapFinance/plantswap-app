import { useCallback, useMemo } from 'react'
import { Interface } from 'ethers'
import type { Currency } from '@pancakeswap/sdk'
import { abi as IUniswapV2PairABI } from '@uniswap/v2-core/build/IUniswapV2Pair.json'
import { useMultipleContractSingleData } from 'state/multicall/hooks'
import { ZapTarget } from './useZapTarget'
import useOpenZapRouter from './useOpenZapRouter'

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
  const openRouter = useOpenZapRouter()

  return useCallback(
    async (plan: PairPlan, onStepStart: (step: PairStepId) => void): Promise<string> => {
      if (!target || !openRouter) throw new Error('Connect your wallet to add liquidity')
      const { currencyA, currencyB, amountA, amountB } = plan
      if (amountA <= 0n || amountB <= 0n) throw new Error('Enter an amount for both tokens')
      const { tokenA, tokenB, lpAddress } = target
      const { ensureAllowance, addLiquidity } = await openRouter()

      if (!currencyA.isNative) {
        onStepStart('approve-a')
        await ensureAllowance(tokenA, amountA)
      }
      if (!currencyB.isNative) {
        onStepStart('approve-b')
        await ensureAllowance(tokenB, amountB)
      }

      onStepStart('add-liquidity')
      const lpAmount = await addLiquidity(
        lpAddress,
        { token: tokenA, amount: amountA, isNative: currencyA.isNative, symbol: currencyA.symbol },
        { token: tokenB, amount: amountB, isNative: currencyB.isNative, symbol: currencyB.symbol },
      )

      onStepStart('stake')
      await onStake(lpAmount)
      return lpAmount
    },
    [target, openRouter, onStake],
  )
}

export default useAddPairAndStake
