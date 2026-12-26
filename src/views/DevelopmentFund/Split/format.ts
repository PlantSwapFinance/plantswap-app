import { formatUnits, parseUnits } from 'ethers'
import { isAddress } from 'utils'

export const sameAddress = (a?: string, b?: string) => Boolean(a && b && a.toLowerCase() === b.toLowerCase())

export const shortAddress = (address: string) => `${address.slice(0, 6)}…${address.slice(-4)}`

export const formatToken = (amount: bigint, decimals = 18) =>
  Number(formatUnits(amount, decimals)).toLocaleString(undefined, { maximumFractionDigits: 6 })

/** `formatToken`, with the amounts it would round to 0 shown as such. */
export const formatAmount = (amount: bigint, decimals: number) =>
  amount > 0n && Number(formatUnits(amount, decimals)) < 0.000001 ? '<0.000001' : formatToken(amount, decimals)

export const formatUsd = (value: number) =>
  `${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}$`

export const formatDate = (timestamp: bigint) =>
  timestamp === 0n ? '—' : new Date(Number(timestamp) * 1000).toLocaleString()

/** The value of a `datetime-local` input as a unix timestamp in seconds, 0 when it is empty. */
export const toTimestamp = (value: string) => (value ? BigInt(Math.floor(new Date(value).getTime() / 1000)) : 0n)

/** The other way round, in the local time zone the input works in. */
export const toDateInput = (timestamp: bigint) => {
  if (timestamp === 0n) return ''
  const date = new Date(Number(timestamp) * 1000)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

export const isWholeNumber = (value: string) => /^\d+$/.test(value)

/** Allocation points and a deposit fee in basis points, as the MasterGardener takes them. */
export const isPoolSetting = (allocPoint: string, depositFeeBP: string) =>
  isWholeNumber(allocPoint) && isWholeNumber(depositFeeBP) && Number(depositFeeBP) <= 10000

/** An error message when `value` is not a non-negative decimal amount. */
export const validateAmount = (value: string): string | null => {
  try {
    return parseUnits(value, 18) >= 0n ? null : 'Must be positive'
  } catch {
    return 'Not a number'
  }
}

export const validateAddress = (value: string): string | null => (isAddress(value) ? null : 'Not a valid address')
