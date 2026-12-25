import React, { lazy, useCallback, useEffect, useRef, useState } from 'react'
import styled from 'styled-components'
import type { Currency, CurrencyAmount, Percent } from '@pancakeswap/sdk'
import { Text } from '@plantswap/uikit'
import { EFFECTS_3D } from 'config/constants/effects'
import { useTranslation } from 'contexts/Localization'
import use3DCapability from 'hooks/use3DCapability'
import useTheme from 'hooks/useTheme'
import { Scene3DBoundary } from 'components/Scene3D'
import { unwrappedToken } from 'utils/wrappedCurrency'
import FormattedPriceImpact from '../components/FormattedPriceImpact'
import useCoinLogos from '../components/useCoinLogos'
import { AnyTrade, REACTIONS, Severity, getCoinRadius, getPondRadius, getReserveShare } from './pondModel'
import usePond, { PondView } from './usePond'
import useRoomBeside from './useRoomBeside'

// three.js and the scene stay out of the first load of /swap.
const PondScene = lazy(() => import('./PondScene'))

const Beside = styled.div`
  position: relative;
  width: 100%;
  max-width: 436px;
`

/** Out of the flow, so the form is exactly where it is without a pond. */
const Panel = styled.section`
  position: absolute;
  top: 0;
  left: calc(100% + 24px);
  overflow: hidden;
  border-radius: 24px;
  background: ${({ theme }) => theme.card.background};
  box-shadow: ${({ theme }) => theme.card.boxShadow};
`

const Stage = styled.div`
  position: relative;
  aspect-ratio: 5 / 4;
  background: ${({ theme }) =>
    theme.isDark
      ? 'linear-gradient(180deg, #2d221f 0%, #183224 100%)'
      : 'linear-gradient(180deg, #dff3ff 0%, #d9f2cf 100%)'};
`

const sceneBoxStyle: React.CSSProperties = { position: 'absolute', inset: 0 }

const Facts = styled.dl`
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 4px 12px;
  margin: 12px 0;

  dd {
    margin: 0;
    text-align: right;
  }
`

const symbolOf = (amount: CurrencyAmount<Currency>): string => unwrappedToken(amount.currency.wrapped).symbol ?? ''

const formatAmount = (amount: CurrencyAmount<Currency>): string =>
  Number(amount.toExact()).toLocaleString(undefined, { notation: 'compact', maximumSignificantDigits: 4 })

const formatUsd = (amount: number): string =>
  amount.toLocaleString(undefined, {
    style: 'currency',
    currency: 'USD',
    notation: 'compact',
    maximumSignificantDigits: 3,
  })

const formatShare = (share: number): string =>
  share < 0.0001 ? '<0.01%' : share.toLocaleString(undefined, { style: 'percent', maximumFractionDigits: 2 })

/** One sentence per state, so a screen reader hears it once and not at every keystroke. */
const useStatusText = ({ status }: PondView, severity: Severity, hasAmount: boolean): string => {
  const { t } = useTranslation()
  if (status === 'empty') return t('Select two tokens to see their pool.')
  if (status === 'loading') return t('Reading the pool…')
  if (status === 'still') return t('Enter an amount to drop your trade into the pool.')
  if (status === 'dry') {
    return hasAmount
      ? t('The pond is dry: no pool has enough liquidity for this trade.')
      : t('These tokens have no pool of their own. Enter an amount to look for a route through other pools.')
  }
  return {
    0: t('A ripple: this trade barely moves the price.'),
    1: t('A few drops: this trade moves the price a little.'),
    2: t('A splash: this trade gets you a worse price.'),
    3: t('A big splash: this trade moves the price a lot.'),
    4: t('The pond drains: this trade is too big for the pool.'),
  }[severity]
}

/** Loading three.js keeps the main thread busy, so let the page show its first quote before. */
const useIdle = (): boolean => {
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

export interface SwapPondProps {
  trade: AnyTrade | undefined
  input: Currency | undefined
  output: Currency | undefined
  /** What the visitor typed, and where. A new amount drops the coin again; a new block does not. */
  typedAmount: string
  hasAmount: boolean
  /** The numbers of the swap page. The pond never works out its own. */
  priceImpact: Percent | undefined
  severity: Severity
}

interface PanelProps extends SwapPondProps {
  width: number
}

const PondPanel: React.FC<PanelProps & { onFail: () => void }> = ({
  trade,
  input,
  output,
  typedAmount,
  hasAmount,
  priceImpact,
  severity,
  width,
  onFail,
}) => {
  const { t } = useTranslation()
  const { isDark } = useTheme()
  const idle = useIdle()

  const pond = usePond({ trade, input, output, hasAmount })
  const { status, reserves, hop, poolUsd } = pond
  const hasPool = reserves.length > 0
  const statusText = useStatusText(pond, severity, hasAmount)
  const coin = hop ? unwrappedToken(hop.input.currency) : input
  const logos = useCoinLogos(coin)

  const hops = trade?.route.pairs.length ?? 0

  return (
    <Panel aria-label={t('The pool as a pond')} style={{ width }}>
      <Stage>
        {idle && (
          <Scene3DBoundary fallback={null} style={sceneBoxStyle} onFail={onFail}>
            <PondScene
              radius={getPondRadius(poolUsd)}
              coinRadius={hop ? getCoinRadius(getReserveShare(hop.pair, hop.input)) : 0}
              dropKey={hop ? `${typedAmount} ${hop.pair.liquidityToken.address} ${severity}` : null}
              reaction={REACTIONS[hop ? severity : 0]}
              restLevel={status === 'dry' ? 0 : 1}
              logos={logos}
              isDark={isDark}
            />
          </Scene3DBoundary>
        )}
      </Stage>
      <div style={{ padding: 16 }}>
        <Text as="h2" bold>
          {hasPool ? t('%pair% pool', { pair: reserves.map(symbolOf).join(' / ') }) : t('The pool as a pond')}
        </Text>
        {hop && hops > 1 && (
          <Text fontSize="14px" color="textSubtle">
            {t('Pool %number% of %total% on the route, and the one this trade moves most.', {
              number: hop.index + 1,
              total: hops,
            })}
          </Text>
        )}
        <Text fontSize="14px" mt="4px" aria-live="polite">
          {statusText}
        </Text>
        {hasPool && (
          <Facts>
            <Text as="dt" fontSize="14px" color="textSubtle">
              {t('In the pool')}
            </Text>
            <dd>
              {reserves.map((side) => (
                <Text key={side.currency.wrapped.address} fontSize="14px">
                  {formatAmount(side)} {symbolOf(side)}
                </Text>
              ))}
            </dd>
            {poolUsd !== undefined && (
              <>
                <Text as="dt" fontSize="14px" color="textSubtle">
                  {t('Pool value')}
                </Text>
                <Text as="dd" fontSize="14px">
                  {t('about %value%', { value: formatUsd(poolUsd) })}
                </Text>
              </>
            )}
            {hop && (
              <>
                <Text as="dt" fontSize="14px" color="textSubtle">
                  {t('This trade takes')}
                </Text>
                <Text as="dd" fontSize="14px">
                  {t('%share% of the %symbol%', {
                    share: formatShare(getReserveShare(hop.pair, hop.output)),
                    symbol: symbolOf(hop.output),
                  })}
                </Text>
                <Text as="dt" fontSize="14px" color="textSubtle">
                  {hops > 1 ? t('Price impact, whole route') : t('Price impact')}
                </Text>
                <dd>
                  <FormattedPriceImpact priceImpact={priceImpact} />
                </dd>
              </>
            )}
          </Facts>
        )}
        {hasPool && (
          <Text fontSize="12px" color="textSubtle">
            {t('A wider pond is a bigger pool. The coin is your trade.')}
          </Text>
        )}
      </div>
    </Panel>
  )
}

/** Without 3D the page is what it was before the pond, and reads nothing for it. */
const PondWith3D: React.FC<PanelProps> = (props) => {
  const capability = use3DCapability()
  const [failed, setFailed] = useState(false)
  const onFail = useCallback(() => setFailed(true), [])

  return capability === 'off' || failed ? null : <PondPanel {...props} onFail={onFail} />
}

/**
 * The swap form, with the pool it trades in as a pond on its right where the
 * window has room for both. Everywhere else, and without 3D, only the form.
 */
const FormWithPond: React.FC<{ pond: SwapPondProps | null; children: React.ReactNode }> = ({ pond, children }) => {
  const box = useRef<HTMLDivElement>(null)
  const room = useRoomBeside(box)

  return (
    <Beside ref={box}>
      {children}
      {EFFECTS_3D.pond && pond && room !== null && <PondWith3D {...pond} width={room} />}
    </Beside>
  )
}

export default FormWithPond
