import type { ChainId, Currency } from '@pancakeswap/sdk'
import { WNATIVE } from '@pancakeswap/sdk'
import currencyEquals from './currencyEquals'

/** Whether a currency is WBNB. Not to be compared with WETH9 of the SDK, which is bridged ETH on BSC. */
export default function isWrappedNative(currency: Currency | null | undefined, chainId: ChainId | undefined): boolean {
  const wrapped = chainId ? WNATIVE[chainId as keyof typeof WNATIVE] : undefined
  return Boolean(currency && wrapped && currencyEquals(currency, wrapped))
}
