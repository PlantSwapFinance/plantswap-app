import BigNumber from 'bignumber.js'
import { Token } from 'config/constants/types'
import { formatNumber, getBalanceNumber, getFullDisplayBalance, toSafeBigNumber } from 'utils/formatBalance'

/** What a wallet can harvest of one token, in the forms the cards, the table and the modals show. */
export interface Earnings {
  /** In the token's smallest unit. */
  raw: BigNumber
  hasEarnings: boolean
  amount: number
  /** Zero while the token's price is not known. */
  dollarValue: number
  /** Every decimal, for the contract call. */
  fullBalance: string
  formattedBalance: string
}

export const getEarnings = (
  pending: BigNumber | string | undefined,
  token: Token,
  tokenPrice: BigNumber | number | undefined,
): Earnings => {
  const raw = toSafeBigNumber(pending)
  const amount = getBalanceNumber(raw, token.decimals)
  return {
    raw,
    hasEarnings: raw.gt(0),
    amount,
    dollarValue: toSafeBigNumber(tokenPrice).times(amount).toNumber(),
    fullBalance: getFullDisplayBalance(raw, token.decimals),
    formattedBalance: formatNumber(amount, 3, 3),
  }
}
