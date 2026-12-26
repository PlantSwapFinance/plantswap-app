import React from 'react'
import styled from 'styled-components'
import { Svg, SvgProps } from '@plantswap/uikit'

export const OuterWedgeWrapper = styled.div`
  z-index: -1;
  overflow: hidden;
  position: absolute;
  width: 100%;
  height: 100%;
  right: 0px;
  top: 0px;
`

export const InnerWedgeWrapper = styled.div<{ fill: string; top?: boolean; width?: string }>`
  position: absolute;
  display: flex;
  width: 100%;
  ${({ top }) => (top ? 'top: 0px' : 'bottom: 0px')};

  svg {
    fill: ${({ fill }) => fill};
    width: ${({ width }) => width || '100%'};
    height: 100%;
    max-height: 48px;
  }
`

export const WedgeTopLeft: React.FC<SvgProps> = (props) => {
  return (
    <Svg viewBox="0 0 1660 48" {...props} preserveAspectRatio="none">
      <path d="M1660 48C1139.02 46.1887 336.256 15.2453 0 0H1660V48Z" />
    </Svg>
  )
}
