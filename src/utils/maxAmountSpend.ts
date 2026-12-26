import { Currency, CurrencyAmount } from '@pancakeswap/sdk'
import { MIN_BNB } from '../config/constants'

/**
 * Given some token amount, return the max that can be spent of it
 * @param currencyAmount to return max of
 */
export function maxAmountSpend(currencyAmount?: CurrencyAmount<Currency>): CurrencyAmount<Currency> | undefined {
  if (!currencyAmount) return undefined
  if (currencyAmount.currency.isNative) {
    const amount = currencyAmount.quotient
    return CurrencyAmount.fromRawAmount(currencyAmount.currency, amount > MIN_BNB ? amount - MIN_BNB : 0n)
  }
  return currencyAmount
}

export default maxAmountSpend
