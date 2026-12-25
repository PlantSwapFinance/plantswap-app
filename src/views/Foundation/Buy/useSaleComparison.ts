import { useMemo } from 'react'
import { ChainId, CurrencyAmount, Token } from '@pancakeswap/sdk'
import { parseUnits } from 'ethers'
import { useCommonPairs, useTradeExactOut } from 'hooks/Trades'
import { useUserSingleHopOnly } from 'state/user/hooks'
import { CostComparison, Deal, compareCosts, getDeal, getRoutes, getSaleCost } from './comparison'
import { PaymentTokenOption, FixedPriceSaleData } from './useFixedPriceSale'
import useQuoteAge from './useQuoteAge'

/**
 * - `idle`: no amount to compare
 * - `closed`: nothing can be bought here
 * - `blocked`: the amount is more than the sale, or this wallet, can take
 * - `updating`: one of the two costs is on its way, or too old to trust
 * - `unavailable`: the market or the sale gives no quote
 * - `ready`: both costs are there
 */
export type ComparisonStatus = 'idle' | 'closed' | 'blocked' | 'updating' | 'unavailable' | 'ready'

export interface SaleComparison {
  status: ComparisonStatus
  /** What the pools ask for the amount typed, in the selected stablecoin. Before gas. */
  marketCost?: bigint
  /** Only with the status `ready`. */
  result?: CostComparison
  /** Whether the sale is worth it at all. `undefined` until the market is read. */
  deal?: Deal
  dealStatus: 'updating' | 'unavailable' | 'ready'
}

interface Inputs {
  data: FixedPriceSaleData | null
  payment?: PaymentTokenOption
  tokenAmount: bigint | null
  /** The most this buyer can take, in whole tokens. */
  limit: number
  /** The exact cost quoted by the sale contract for `tokenAmount`; `null` while it loads. */
  cost: bigint | null
  costFailed: boolean
}

/** The one place that decides which of the two is cheaper. The form and the scale both show what it returns. */
const useSaleComparison = ({ data, payment, tokenAmount, limit, cost, costFailed }: Inputs): SaleComparison => {
  const saleToken = useMemo(
    () => (data ? new Token(ChainId.BSC, data.saleToken as `0x${string}`, 18, data.saleSymbol) : undefined),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data?.saleToken, data?.saleSymbol],
  )
  const paymentToken = useMemo(
    () =>
      payment ? new Token(ChainId.BSC, payment.address as `0x${string}`, payment.decimals, payment.symbol) : undefined,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [payment?.address, payment?.decimals, payment?.symbol],
  )
  const amountOut = useMemo(
    () => (saleToken && tokenAmount ? CurrencyAmount.fromRawAmount(saleToken, tokenAmount) : undefined),
    [saleToken, tokenAmount],
  )

  const age = useQuoteAge()
  const trade = useTradeExactOut(paymentToken, amountOut)
  const marketCost = trade?.inputAmount.quotient

  const { pairs, loading } = useCommonPairs(paymentToken, saleToken)
  const [singleHopOnly] = useUserSingleHopOnly()
  const rawPrice = data?.rawPrice
  const deal = useMemo(() => {
    if (!paymentToken || !saleToken || rawPrice === undefined || pairs.length === 0 || !(limit > 0)) return null
    const routes = getRoutes(pairs, paymentToken, saleToken, singleHopOnly ? 1 : undefined)
    const max = parseUnits(limit.toFixed(6), 18)
    return getDeal(routes, (amount) => getSaleCost(rawPrice, paymentToken.decimals, amount), max)
  }, [pairs, paymentToken, saleToken, rawPrice, limit, singleHopOnly])

  const isMarketLoading = age !== 'gone' && (!paymentToken || loading || age !== 'fresh')
  const base = {
    marketCost,
    deal: deal ?? undefined,
    dealStatus: isMarketLoading ? 'updating' : age === 'gone' || !deal ? 'unavailable' : 'ready',
  } as const

  if (!data || (data.saleOpen && !tokenAmount)) return { ...base, status: 'idle' }
  if (!data.saleOpen) return { ...base, status: 'closed' }
  if (Number(tokenAmount) / 1e18 > limit) return { ...base, status: 'blocked' }
  if (costFailed || age === 'gone') return { ...base, status: 'unavailable' }
  if (isMarketLoading || cost === null) return { ...base, status: 'updating' }
  // The pools have been read, and none of them can deliver this amount.
  if (marketCost === undefined) return { ...base, status: 'unavailable' }
  return { ...base, status: 'ready', result: compareCosts(cost, marketCost) }
}

export default useSaleComparison
