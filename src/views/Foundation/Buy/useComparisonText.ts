import { useTranslation } from 'contexts/Localization'
import type { SaleComparison } from './useSaleComparison'

/** Two leading digits: the break-even moves with every trade in the pools, so more would be false precision. */
export const formatBreakEven = (breakEven: bigint): string =>
  (Number(breakEven) / 1e18).toLocaleString(undefined, { maximumSignificantDigits: 2 })

const formatRatio = (ratio: number): string =>
  Math.abs(ratio).toLocaleString(undefined, { style: 'percent', maximumFractionDigits: 1 })

export const formatPayment = (amount: number): string =>
  amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: amount < 1 ? 4 : 2 })

export interface ComparisonText {
  /** Which of the two costs less for the amount typed. Empty when there is no amount. */
  verdict: string
  /** The same without numbers, for screen readers: it only changes when the answer does. */
  announcement: string
  /** Whether the fixed price is worth it at all, whatever the amount. */
  deal: string
  /** Buying from the pools is the better choice, or the only one. */
  suggestSwap: boolean
}

interface Inputs {
  comparison: SaleComparison
  saleSymbol: string
  paymentSymbol: string
  paymentDecimals: number
  /** The sale's limits leave this buyer less than the whole stock. */
  isLimited: boolean
}

/** Puts the comparison into words, once for the form and the stand. */
const useComparisonText = ({
  comparison: { status, result, deal, dealStatus },
  saleSymbol,
  paymentSymbol,
  paymentDecimals,
  isLimited,
}: Inputs): ComparisonText => {
  const { t } = useTranslation()

  const getDealText = (): string => {
    if (status === 'closed')
      return t('The sale is closed, so only the market sells %symbol% now.', { symbol: saleSymbol })
    if (dealStatus === 'updating') return t('Reading the market…')
    if (dealStatus === 'unavailable' || !deal) return t('The comparison is unavailable: the market gives no quote now.')
    if (deal.kind === 'always') return t('The fixed price is below the market: any amount costs less here.')
    if (deal.kind === 'from') {
      return t('The market is cheaper for small amounts. From about %amount% %symbol%, it costs less here.', {
        amount: formatBreakEven(deal.breakEven),
        symbol: saleSymbol,
      })
    }
    return isLimited
      ? t('The market is cheaper now, even for the most you can buy here.')
      : t('The market is cheaper now, even for the whole stock.')
  }

  const getVerdict = (): { verdict: string; announcement: string } => {
    const same = (text: string) => ({ verdict: text, announcement: text })
    if (status === 'updating') return { verdict: t('Updating the comparison…'), announcement: '' }
    if (status === 'unavailable') return same(t('The comparison is unavailable: the market gives no quote now.'))
    if (status === 'blocked') return same(t('This is more than you can buy here.'))
    if (status !== 'ready' || !result) return same('')
    if (result.winner === 'even') return same(t('About the same price here and on the market'))
    const saving = Math.abs(Number(result.difference)) / 10 ** paymentDecimals
    const data = { amount: `${formatPayment(saving)} ${paymentSymbol}`, percent: formatRatio(result.ratio) }
    return result.winner === 'sale'
      ? { verdict: t('Cheaper here by %amount% (%percent%)', data), announcement: t('Cheaper here') }
      : { verdict: t('Cheaper on the market by %amount% (%percent%)', data), announcement: t('Cheaper on the market') }
  }

  return {
    ...getVerdict(),
    deal: getDealText(),
    suggestSwap: status === 'closed' || result?.winner === 'market' || deal?.kind === 'never',
  }
}

export default useComparisonText
