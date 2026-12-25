import { useMemo } from 'react'
import type { Currency, CurrencyAmount, Pair, Token } from '@pancakeswap/sdk'
import { ChainId } from '@pancakeswap/sdk'
import { BASES_TO_CHECK_TRADES_AGAINST } from 'config/constants'
import useBUSDPrice from 'hooks/useBUSDPrice'
import useDebounce from 'hooks/useDebounce'
import { PairState, usePair } from 'hooks/usePairs'
import { AnyTrade, Hop, getMostMovedHop, hasLiquidity } from './pondModel'

/**
 * - `empty`: no two tokens chosen yet
 * - `loading`: the pool is not read yet
 * - `dry`: no pool can take this trade, or there is no direct pool to show
 * - `still`: a pool, and no amount yet
 * - `trade`: a pool with a trade in it
 */
export type PondStatus = 'empty' | 'loading' | 'dry' | 'still' | 'trade'

export interface PondView {
  status: PondStatus
  pair: Pair | null
  /** What the pool holds, the token that is sold first. */
  reserves: CurrencyAmount<Token>[]
  /** What the trade does to the pool. Only with a trade. */
  hop: Hop | null
  /** Value of the pool in dollars, when a price is known. */
  poolUsd: number | undefined
}

/** Pools arrive one by one while a route is searched. Do not call it dry before they had a chance. */
const DRY_AFTER_MS = 800

/** The token with the most trustworthy price: one that routes go through, rather than one with a single small pool. */
const getPricedToken = (pair: Pair | null): Token | undefined => {
  if (!pair) return undefined
  const bases = BASES_TO_CHECK_TRADES_AGAINST[pair.chainId as ChainId] ?? []
  return [pair.token0, pair.token1].find((token) => bases.some((base) => base.equals(token))) ?? pair.token0
}

interface PondInputs {
  trade: AnyTrade | undefined
  input: Currency | undefined
  output: Currency | undefined
  hasAmount: boolean
}

/** Which pool the pond stands for. Everything comes from the trade and the reserves the swap page reads anyway. */
const usePond = ({ trade, input, output, hasAmount }: PondInputs): PondView => {
  const [directState, directPair] = usePair(input, output)
  const hop = useMemo(() => (trade ? getMostMovedHop(trade) : null), [trade])

  const isDry = Boolean(
    input && output && !trade && directState !== PairState.LOADING && (hasAmount || !hasLiquidity(directPair)),
  )
  const wasDry = useDebounce(isDry, DRY_AFTER_MS)

  const isStill = !hasAmount && hasLiquidity(directPair)
  const pair = hop?.pair ?? (isStill ? directPair : null)
  const pricedToken = getPricedToken(pair)
  const price = useBUSDPrice(pricedToken)
  const poolUsd =
    pair && pricedToken && price
      ? 2 * Number(pair.reserveOf(pricedToken).toExact()) * Number(price.toSignificant(6))
      : undefined

  let status: PondStatus = 'loading'
  if (hop) status = 'trade'
  else if (!input || !output) status = 'empty'
  else if (isDry && wasDry) status = 'dry'
  else if (isStill) status = 'still'

  const sold = hop?.input.currency ?? input?.wrapped
  const reserves = pair ? [pair.reserve0, pair.reserve1] : []
  if (sold && pair?.token1.equals(sold)) reserves.reverse()

  return { status, pair, reserves, hop, poolUsd }
}

export default usePond
