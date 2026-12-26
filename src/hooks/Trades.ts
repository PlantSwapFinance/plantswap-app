import { isTradeBetter } from 'utils/trades'
import { SwapTrade } from 'utils/types'
import type { Currency } from '@pancakeswap/sdk'
import { BestTradeOptions, CurrencyAmount, Pair, Token, Trade } from '@pancakeswap/sdk'
import flatMap from 'lodash/flatMap'
import { useMemo } from 'react'
import useActiveWeb3React from 'hooks/useActiveWeb3React'

import { useUserSingleHopOnly } from 'state/user/hooks'
import {
  BASES_TO_CHECK_TRADES_AGAINST,
  CUSTOM_BASES,
  BETTER_TRADE_LESS_HOPS_THRESHOLD,
  ADDITIONAL_BASES,
} from '../config/constants'
import { PairState, usePairs } from './usePairs'
import { wrappedCurrency } from '../utils/wrappedCurrency'

import { useUnsupportedTokens } from './Tokens'

/** The pools a trade between two currencies can go through, and whether some of them are still being read. */
export function useCommonPairs(currencyA?: Currency, currencyB?: Currency): { pairs: Pair[]; loading: boolean } {
  const { chainId } = useActiveWeb3React()

  const [tokenA, tokenB] = chainId
    ? [wrappedCurrency(currencyA, chainId), wrappedCurrency(currencyB, chainId)]
    : [undefined, undefined]

  const bases: Token[] = useMemo(() => {
    if (!chainId) return []

    const common = BASES_TO_CHECK_TRADES_AGAINST[chainId] ?? []
    const additionalA = tokenA ? (ADDITIONAL_BASES[chainId]?.[tokenA.address] ?? []) : []
    const additionalB = tokenB ? (ADDITIONAL_BASES[chainId]?.[tokenB.address] ?? []) : []

    return [...common, ...additionalA, ...additionalB]
  }, [chainId, tokenA, tokenB])

  const basePairs: [Token, Token][] = useMemo(
    () => flatMap(bases, (base): [Token, Token][] => bases.map((otherBase) => [base, otherBase])),
    [bases],
  )

  const allPairCombinations: [Token, Token][] = useMemo(
    () =>
      tokenA && tokenB
        ? [
            // the direct pair
            [tokenA, tokenB],
            // token A against all bases
            ...bases.map((base): [Token, Token] => [tokenA, base]),
            // token B against all bases
            ...bases.map((base): [Token, Token] => [tokenB, base]),
            // each base against all bases
            ...basePairs,
          ]
            .filter((tokens): tokens is [Token, Token] => Boolean(tokens[0] && tokens[1]))
            .filter(([t0, t1]) => t0.address !== t1.address)
            .filter(([tokenA_, tokenB_]) => {
              if (!chainId) return true
              const customBases = CUSTOM_BASES[chainId]

              const customBasesA: Token[] | undefined = customBases?.[tokenA_.address]
              const customBasesB: Token[] | undefined = customBases?.[tokenB_.address]

              if (!customBasesA && !customBasesB) return true

              if (customBasesA && !customBasesA.find((base) => tokenB_.equals(base))) return false
              if (customBasesB && !customBasesB.find((base) => tokenA_.equals(base))) return false

              return true
            })
        : [],
    [tokenA, tokenB, bases, basePairs, chainId],
  )

  const allPairs = usePairs(allPairCombinations)

  const loading = allPairs.some(([state]) => state === PairState.LOADING)

  // only pass along valid pairs, non-duplicated pairs
  const pairs = useMemo(
    () =>
      Object.values(
        allPairs
          // filter out invalid pairs
          .filter((result): result is [PairState.EXISTS, Pair] => Boolean(result[0] === PairState.EXISTS && result[1]))
          // filter out duplicated pairs
          .reduce<{ [pairAddress: string]: Pair }>((memo, [, curr]) => {
            memo[curr.liquidityToken.address] = memo[curr.liquidityToken.address] ?? curr
            return memo
          }, {}),
      ),
    [allPairs],
  )

  return { pairs, loading }
}

const MAX_HOPS = 3

/** The best trade of up to MAX_HOPS hops. More hops have to be better by a threshold, as they cost more gas. */
const findBestTrade = (
  getBestTrade: (options: BestTradeOptions) => SwapTrade | undefined,
  singleHopOnly: boolean,
): SwapTrade | null => {
  let bestTradeSoFar: SwapTrade | null = null
  for (let maxHops = 1; maxHops <= (singleHopOnly ? 1 : MAX_HOPS); maxHops++) {
    const currentTrade = getBestTrade({ maxHops, maxNumResults: 1 })
    if (isTradeBetter(bestTradeSoFar, currentTrade, BETTER_TRADE_LESS_HOPS_THRESHOLD)) {
      bestTradeSoFar = currentTrade
    }
  }
  return bestTradeSoFar
}

/**
 * Returns the best trade for the exact amount of tokens in to the given token out
 */
export function useTradeExactIn(currencyAmountIn?: CurrencyAmount<Currency>, currencyOut?: Currency): SwapTrade | null {
  const { pairs } = useCommonPairs(currencyAmountIn?.currency, currencyOut)
  const [singleHopOnly] = useUserSingleHopOnly()

  return useMemo(() => {
    if (!currencyAmountIn || !currencyOut || pairs.length === 0) return null
    return findBestTrade(
      (options) => Trade.bestTradeExactIn(pairs, currencyAmountIn, currencyOut, options)[0],
      singleHopOnly,
    )
  }, [pairs, currencyAmountIn, currencyOut, singleHopOnly])
}

/**
 * Returns the best trade for the token in to the exact amount of token out
 */
export function useTradeExactOut(
  currencyIn?: Currency,
  currencyAmountOut?: CurrencyAmount<Currency>,
): SwapTrade | null {
  const { pairs } = useCommonPairs(currencyIn, currencyAmountOut?.currency)
  const [singleHopOnly] = useUserSingleHopOnly()

  return useMemo(() => {
    if (!currencyIn || !currencyAmountOut || pairs.length === 0) return null
    return findBestTrade(
      (options) => Trade.bestTradeExactOut(pairs, currencyIn, currencyAmountOut, options)[0],
      singleHopOnly,
    )
  }, [currencyIn, currencyAmountOut, pairs, singleHopOnly])
}

export function useIsTransactionUnsupported(currencyIn?: Currency, currencyOut?: Currency): boolean {
  const unsupportedTokens: { [address: string]: Token } = useUnsupportedTokens()
  const { chainId } = useActiveWeb3React()

  const tokenIn = wrappedCurrency(currencyIn, chainId)
  const tokenOut = wrappedCurrency(currencyOut, chainId)

  // no wallet or list yet: nothing is known to be unsupported
  return [tokenIn, tokenOut].some((token) => Boolean(token && unsupportedTokens?.[token.address]))
}
