import type { Currency } from '@pancakeswap/sdk'
import { Token } from '@pancakeswap/sdk'
import useCurrencyLogoSrcs from 'components/Logo/useCurrencyLogoSrcs'

/** The logos the swap page shows, then the ones the app serves itself, which always load. */
const useCoinLogos = (currency: Currency | undefined): string[] => {
  const srcs = useCurrencyLogoSrcs(currency)
  return currency instanceof Token ? [...srcs, `/images/tokens/${currency.address}.png`] : ['/images/tokens/bnb.png']
}

export default useCoinLogos
