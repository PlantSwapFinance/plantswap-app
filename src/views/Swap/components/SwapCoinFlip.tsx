import React, { lazy, useState } from 'react'
import type { Currency } from '@pancakeswap/sdk'
import { Token } from '@pancakeswap/sdk'
import { canPlay } from 'components/Effects3D'
import useCurrencyLogoSrcs from 'components/Logo/useCurrencyLogoSrcs'
import { Scene3DBoundary } from 'components/Scene3D'

const SwapCoinFlipScene = lazy(() => import('./SwapCoinFlipScene'))

const SIZE = 96
const BOX_STYLE: React.CSSProperties = { width: SIZE, height: SIZE }
const FALLBACK_STYLE: React.CSSProperties = {
  height: '100%',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
}

/** The logos the swap page shows, then the ones the app serves itself, which always load. */
const useCoinLogos = (currency: Currency): string[] => {
  const srcs = useCurrencyLogoSrcs(currency)
  return currency instanceof Token ? [...srcs, `/images/tokens/${currency.address}.png`] : ['/images/tokens/bnb.png']
}

interface SwapCoinFlipProps {
  input: Currency
  output: Currency
  /** Shown while the coin loads and where it does not run. */
  fallback: React.ReactNode
}

/** A coin with the token sold on one side and the token bought on the other. It flips once and lands on the latter. */
const SwapCoinFlip: React.FC<SwapCoinFlipProps> = ({ input, output, fallback }) => {
  // The swap form behind the modal can change once the swap is sent; the coin keeps the tokens that were swapped.
  const [swapped] = useState({ input, output })
  const [enabled] = useState(() => canPlay('swap'))
  const inputLogos = useCoinLogos(swapped.input)
  const outputLogos = useCoinLogos(swapped.output)
  const icon = <div style={FALLBACK_STYLE}>{fallback}</div>

  return enabled ? (
    <Scene3DBoundary fallback={icon} style={BOX_STYLE}>
      <SwapCoinFlipScene inputLogos={inputLogos} outputLogos={outputLogos} />
    </Scene3DBoundary>
  ) : (
    fallback
  )
}

export default SwapCoinFlip
