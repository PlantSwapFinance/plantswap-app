import { formatUnits } from 'ethers'
import { DEVELOPMENT_FUND_SPLIT } from 'config/constants/fundWallets'
import { RouteQuote, splitBalance } from 'utils/fundSplit'
import type { Sort } from '../components/SortableHeader'
import { isPlant } from './routerQuotes'
import { NATIVE_TOKEN, TokenBalance } from './useWalletTokenBalances'

/** BNB pays the wallets' gas: it is listed for information and never split, swapped or burned. */
export const isNative = (token: TokenBalance) => token.address === NATIVE_TOKEN

export const getSplit = (token: TokenBalance) => splitBalance(token.balance, DEVELOPMENT_FUND_SPLIT)

/**
 * Columns the table can be sorted by. Amounts of different tokens are not comparable, so the
 * balance and split columns sort by USD value, and the PLANT columns by the PLANT they amount to.
 */
export type SortKey = 'token' | 'balance' | 'burn' | 'trees' | 'treasury' | 'buys' | 'burned'

/** The value a row sorts by in `key`, or null when it has none (such rows sort last). */
const sortValue = (
  token: TokenBalance,
  key: SortKey,
  usdValues: Record<string, number>,
  plantQuotes: Record<string, RouteQuote | null>,
): string | number | null => {
  if (key === 'token') return token.symbol.toLowerCase()
  const usd = usdValues[token.address]
  if (key === 'balance') return usd ?? null
  if (isNative(token)) return null
  if (key === 'buys' || key === 'burned') {
    // PLANT is burned as it is, and never bought.
    if (isPlant(token)) return key === 'burned' ? Number(formatUnits(token.balance, token.decimals)) : null
    const quote = plantQuotes[token.address]
    return quote && !token.isLp ? Number(formatUnits(quote.amountOut, 18)) : null
  }
  // A part of the balance is worth its share of the token's USD value.
  if (usd === undefined || token.balance === 0n) return null
  return (usd * Number(getSplit(token)[key])) / Number(token.balance)
}

const compareRows = (a: string | number | null, b: string | number | null, direction: 'asc' | 'desc') => {
  if (a === null || b === null) return a === b ? 0 : a === null ? 1 : -1
  const order = typeof a === 'string' && typeof b === 'string' ? a.localeCompare(b) : Number(a) - Number(b)
  return direction === 'asc' ? order : -order
}

export const sortTokens = (
  tokens: TokenBalance[],
  { key, direction }: Sort<SortKey>,
  usdValues: Record<string, number>,
  plantQuotes: Record<string, RouteQuote | null>,
) =>
  [...tokens].sort((a, b) =>
    compareRows(sortValue(a, key, usdValues, plantQuotes), sortValue(b, key, usdValues, plantQuotes), direction),
  )
