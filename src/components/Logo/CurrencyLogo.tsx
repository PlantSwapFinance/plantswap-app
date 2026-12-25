import type { Currency } from '@pancakeswap/sdk'
import { Ether } from 'constants/ether'
import { BinanceIcon } from '@plantswap/uikit'
import React from 'react'
import styled from 'styled-components'
import Logo from './Logo'
import useCurrencyLogoSrcs from './useCurrencyLogoSrcs'

const StyledLogo = styled(Logo)<{ size: string }>`
  width: ${({ size }) => size};
  height: ${({ size }) => size};
`

export default function CurrencyLogo({
  currency,
  size = '24px',
  style,
}: {
  currency?: Currency
  size?: string
  style?: React.CSSProperties
}) {
  const srcs = useCurrencyLogoSrcs(currency)

  if (currency === Ether || currency?.isNative) {
    return <BinanceIcon width={size} style={style} />
  }

  return <StyledLogo size={size} srcs={srcs} alt={`${currency?.symbol ?? 'token'} logo`} style={style} />
}
