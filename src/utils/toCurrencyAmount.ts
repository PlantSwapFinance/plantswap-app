import type { Currency } from '@pancakeswap/sdk'
import { CurrencyAmount } from '@pancakeswap/sdk'

/**
 * A value read from the chain as an amount of `currency`. `undefined` means it is not read yet, so zero is an
 * amount like any other.
 */
export const toCurrencyAmount = <T extends Currency>(currency: T, value: { toString(): string } | undefined) =>
  value === undefined ? undefined : CurrencyAmount.fromRawAmount(currency, value.toString())
