import BigNumber from 'bignumber.js'
import { Token } from 'config/constants/types'
import { getImageUrlFromToken } from 'components/TokenImage'
import { getBalanceNumber } from 'utils/formatBalance'
import { FarmStat, FarmToken } from './types'

/** A token as the farm scene draws it: its coin shows the logo the app already serves. */
export const toFarmToken = (token: Token): FarmToken => {
  const imageUrl = getImageUrlFromToken(token)
  return { key: imageUrl, symbol: token.symbol, imageUrl }
}

export const isPositive = (value: BigNumber | string | number | undefined | null): boolean =>
  value !== undefined && value !== null && new BigNumber(value).gt(0)

/**
 * A balance in whole tokens. Zero while it has not been fetched: pages hold
 * pools and farms before their totals and the wallet's data arrive.
 */
export const toAmount = (balance: BigNumber | string | number | undefined | null, decimals = 18): number => {
  if (balance === undefined || balance === null) return 0
  const amount = getBalanceNumber(new BigNumber(balance), decimals)
  return Number.isFinite(amount) ? amount : 0
}

export const formatAmount = (value: number, maximumFractionDigits = 2): string =>
  value.toLocaleString(undefined, { maximumFractionDigits })

export const formatUsd = (value: number, maximumFractionDigits = 0): string =>
  `$${formatAmount(value, maximumFractionDigits)}`

/**
 * The billboard lines every earn page shows. Lines whose number is not
 * known yet are left out; `fallback` is shown when none is.
 */
export const getFarmStats = (
  lines: { label: string; value: number; format: (value: number) => string }[],
  fallback: FarmStat,
): FarmStat[] => {
  const stats = lines
    .filter(({ value }) => Number.isFinite(value) && value > 0)
    .map(({ label, value, format }) => ({ label, value: format(value) }))
  return stats.length > 0 ? stats : [fallback]
}
