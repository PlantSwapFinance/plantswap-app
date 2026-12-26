import type { Currency, Trade, TradeType } from '@pancakeswap/sdk'

export type MultiCallResponse<T> = T | null

// `utils/sdkCompat` adds this getter at run time.
declare module '@pancakeswap/swap-sdk-core' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- a merged declaration repeats the type parameters
  interface CurrencyAmount<T extends Currency> {
    /** @deprecated Same as `quotient`, which new code should use. */
    readonly raw: bigint
  }
}

/** A trade between any two currencies, whichever side is exact. */
export type SwapTrade = Trade<Currency, Currency, TradeType>
