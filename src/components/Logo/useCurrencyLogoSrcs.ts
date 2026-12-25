import { useMemo } from 'react'
import type { Currency } from '@pancakeswap/sdk'
import { Token } from '@pancakeswap/sdk'
import { Ether } from 'constants/ether'
import useHttpLocations from '../../hooks/useHttpLocations'
import { WrappedTokenInfo } from '../../state/lists/hooks'
import getTokenLogoURL from '../../utils/getTokenLogoURL'

/** Where to look for the logo of a currency, best first. Empty for BNB, which has an icon instead. */
const useCurrencyLogoSrcs = (currency?: Currency): string[] => {
  const uriLocations = useHttpLocations(currency instanceof WrappedTokenInfo ? currency.logoURI : undefined)

  return useMemo(() => {
    if (currency === Ether || currency?.isNative) return []

    if (currency instanceof Token) {
      if (currency instanceof WrappedTokenInfo) {
        return [...uriLocations, getTokenLogoURL(currency.address)]
      }
      return [getTokenLogoURL(currency.address)]
    }
    return []
  }, [currency, uriLocations])
}

export default useCurrencyLogoSrcs
