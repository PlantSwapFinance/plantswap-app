import type { ChainId, Currency } from '@pancakeswap/sdk'
import { currencyId } from 'utils/currencyId'
import isWrappedNative from 'utils/isWrappedNative'
import { wrappedCurrency } from 'utils/wrappedCurrency'

export interface ReceiveLink {
  receives: 'BNB' | 'WBNB'
  to: string
}

/**
 * The same pool with the other form of BNB: WBNB when the page pays out BNB, BNB when it pays out WBNB.
 * Undefined when the pool has no BNB side.
 */
export function getReceiveLink(
  currencyA: Currency | undefined,
  currencyB: Currency | undefined,
  chainId: ChainId | undefined,
): ReceiveLink | undefined {
  if (!currencyA || !currencyB || !chainId) return undefined

  if (currencyA.isNative || currencyB.isNative) {
    const [idA, idB] = [currencyA, currencyB].map((currency) => wrappedCurrency(currency, chainId)?.address)
    return { receives: 'WBNB', to: `/remove/${idA}/${idB}` }
  }

  if (isWrappedNative(currencyA, chainId) || isWrappedNative(currencyB, chainId)) {
    const [idA, idB] = [currencyA, currencyB].map((currency) =>
      isWrappedNative(currency, chainId) ? 'BNB' : currencyId(currency),
    )
    return { receives: 'BNB', to: `/remove/${idA}/${idB}` }
  }

  return undefined
}
