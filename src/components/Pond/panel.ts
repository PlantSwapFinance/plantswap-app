import { useEffect, useState } from 'react'
import styled from 'styled-components'
import type { Currency, CurrencyAmount } from '@pancakeswap/sdk'
import { unwrappedToken } from 'utils/wrappedCurrency'

/** The parts of a panel beside a form that shows a pond above and its numbers below. No three.js here. */

export const Beside = styled.div`
  position: relative;
  width: 100%;
  max-width: 436px;
`

/** Out of the flow, so the form is exactly where it is without a pond. */
export const Panel = styled.section`
  position: absolute;
  top: 0;
  left: calc(100% + 24px);
  overflow: hidden;
  border-radius: 24px;
  background: ${({ theme }) => theme.card.background};
  box-shadow: ${({ theme }) => theme.card.boxShadow};
`

/** As high as the form, so the pond stays in view while someone scrolls down a long form. */
export const Rail = styled.div`
  position: absolute;
  top: 0;
  bottom: 0;
  left: calc(100% + 24px);
`

export const StickyPanel = styled(Panel)`
  position: sticky;
  top: 80px;
  left: auto;
`

export const Stage = styled.div`
  position: relative;
  aspect-ratio: 5 / 4;
  background: ${({ theme }) =>
    theme.isDark
      ? 'linear-gradient(180deg, #2d221f 0%, #183224 100%)'
      : 'linear-gradient(180deg, #dff3ff 0%, #d9f2cf 100%)'};
`

export const sceneBoxStyle: React.CSSProperties = { position: 'absolute', inset: 0 }

export const Facts = styled.dl`
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 4px 12px;
  margin: 12px 0;

  dd {
    margin: 0;
    text-align: right;
  }
`

/** The colour a token's water has in the pond. */
export const Swatch = styled.span<{ $color: string }>`
  display: inline-block;
  width: 10px;
  height: 10px;
  margin-right: 6px;
  border-radius: 50%;
  border: 1px solid ${({ theme }) => theme.colors.textSubtle};
  background: ${({ $color }) => $color};
`

export const symbolOf = (amount: CurrencyAmount<Currency>): string =>
  unwrappedToken(amount.currency.wrapped).symbol ?? ''

export const formatAmount = (amount: CurrencyAmount<Currency>): string =>
  Number(amount.toExact()).toLocaleString(undefined, { notation: 'compact', maximumSignificantDigits: 4 })

export const formatUsd = (amount: number): string =>
  amount.toLocaleString(undefined, {
    style: 'currency',
    currency: 'USD',
    notation: 'compact',
    maximumSignificantDigits: 3,
  })

export const formatShare = (share: number): string =>
  share < 0.0001 ? '<0.01%' : share.toLocaleString(undefined, { style: 'percent', maximumFractionDigits: 2 })

/** Loading three.js keeps the main thread busy, so let the page show its first quote before. */
export const useIdle = (): boolean => {
  const [idle, setIdle] = useState(false)
  useEffect(() => {
    if (typeof window.requestIdleCallback !== 'function') {
      const timer = window.setTimeout(() => setIdle(true), 1000)
      return () => window.clearTimeout(timer)
    }
    const handle = window.requestIdleCallback(() => setIdle(true), { timeout: 3000 })
    return () => window.cancelIdleCallback(handle)
  }, [])
  return idle
}
