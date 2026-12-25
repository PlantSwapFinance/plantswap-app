import React, { lazy, useCallback, useMemo, useRef, useState } from 'react'
import styled from 'styled-components'
import type { Currency, CurrencyAmount, Pair } from '@pancakeswap/sdk'
import { Button, Text } from '@plantswap/uikit'
import { EFFECTS_3D } from 'config/constants/effects'
import { useTranslation } from 'contexts/Localization'
import use3DCapability from 'hooks/use3DCapability'
import usePrefersReducedMotion from 'hooks/usePrefersReducedMotion'
import useTheme from 'hooks/useTheme'
import useCoinLogos from 'components/Logo/useCoinLogos'
import {
  Beside,
  Facts,
  Panel,
  Stage,
  formatAmount,
  formatUsd,
  sceneBoxStyle,
  symbolOf,
  useIdle,
} from 'components/Pond/panel'
import { getCoinRadius, hasLiquidity } from 'components/Pond/pondModel'
import usePoolUsd from 'components/Pond/usePoolUsd'
import useRoomBeside from 'components/Pond/useRoomBeside'
import { SECOND_WATER, FIRST_WATER } from 'components/Pond/waterColors'
import { Scene3DBoundary } from 'components/Scene3D'
import { getImpermanentLoss } from 'utils/calculators'
import { usePriceChangeText } from '../PriceChangeCard'
import { PRICE_CHANGES, TODAY, getPriceRatio, isPricedFirst } from '../priceChange'
import GateSlider from './GateSlider'
import { STAGE_ASPECT } from './springsLayout'
import {
  SAMPLE_SHARE,
  SampleTrade,
  getDepositPondRadius,
  getGateScale,
  getLevel,
  getLevelAfterLoss,
  getMovedAmount,
  getOpenLilies,
  getOpening,
  getSampleReaction,
  getSampleTrade,
  getSplit,
} from './springsModel'
import type { SampleTest, SpringsTarget, TestPhase } from './springsMotion'

// three.js and the scene stay out of the first load of /add.
const SpringsScene = lazy(() => import('./SpringsScene'))

/** As high as the form, so the pond stays in view while someone scrolls down to the price control. */
const Rail = styled.div`
  position: absolute;
  top: 0;
  bottom: 0;
  left: calc(100% + 24px);
`

const StickyPanel = styled(Panel)`
  position: sticky;
  top: 80px;
  left: auto;
`

const SpringsStage = styled(Stage)`
  aspect-ratio: ${STAGE_ASPECT};
`

const Chip = styled(Text)`
  position: absolute;
  left: 50%;
  bottom: 8px;
  transform: translateX(-50%);
  padding: 4px 10px;
  border-radius: 12px;
  background: ${({ theme }) => theme.card.background};
  white-space: nowrap;
`

/** The colour a token's water has in the pond. */
const Swatch = styled.span<{ $color: string }>`
  display: inline-block;
  width: 10px;
  height: 10px;
  margin-right: 6px;
  border-radius: 50%;
  border: 1px solid ${({ theme }) => theme.colors.textSubtle};
  background: ${({ $color }) => $color};
`

const formatImpact = (impact: number): string => (impact < 0.01 ? '<0.01%' : `${impact.toFixed(2)}%`)

export interface SpringsProps {
  currencies: [Currency | undefined, Currency | undefined]
  /** The amounts of the form. */
  amounts: [CurrencyAmount<Currency> | undefined, CurrencyAmount<Currency> | undefined]
  /** What the fields of the form show. */
  fields: [string, string]
  onInput: [(value: string) => void, (value: string) => void]
  pair: Pair | null | undefined
  isLoading: boolean
  isNew: boolean
  /** The deposit's share of the pool, as a part of 1 and as the form writes it. */
  share: number
  shareText: string
  /** Place in PRICE_CHANGES. */
  priceStep: number
}

interface PanelProps extends SpringsProps {
  width: number
}

const PriceChangeText: React.FC<{ first: Currency; second: Currency; step: number }> = ({ first, second, step }) => {
  const { t } = useTranslation()
  return (
    <>
      <Text fontSize="14px" mt="8px">
        {usePriceChangeText(first, second, step)}
      </Text>
      <Text fontSize="12px" color="textSubtle" mt="4px">
        {t(
          'The red ring marks what holding both tokens would be worth. The gap down to the water is drawn larger than it is.',
        )}
      </Text>
    </>
  )
}

/** One sentence per state, so a screen reader hears it once and not at every keystroke. */
const useStatusText = ({ currencies, isLoading, isNew }: SpringsProps, hasDeposit: boolean): string => {
  const { t } = useTranslation()
  if (!currencies[0] || !currencies[1]) return t('Select two tokens to see their pool.')
  if (isLoading) return t('Reading the pool…')
  if (isNew) {
    return hasDeposit
      ? t('You fill this pond on your own. The two amounts set the price of the pool.')
      : t('This pool holds nothing yet. Lift each gate as far as you like: the two amounts set its price.')
  }
  return hasDeposit
    ? t('Your deposit fills the pond. The open lilies show your share of the pool.')
    : t('Lift a gate or enter an amount. Both springs open together, in the ratio of the pool.')
}

const SpringsPanel: React.FC<PanelProps & { onFail: () => void }> = ({ width, onFail, ...props }) => {
  const { currencies, amounts, fields, onInput, pair, isNew, share, shareText, priceStep } = props
  const { t } = useTranslation()
  const { isDark } = useTheme()
  const reducedMotion = usePrefersReducedMotion()
  const idle = useIdle()
  const poolUsd = usePoolUsd(pair)

  const [first, second] = currencies
  const [firstAmount, secondAmount] = amounts
  const hasPool = hasLiquidity(pair)
  const hasDeposit = Boolean(firstAmount && secondAmount)
  const statusText = useStatusText(props, hasDeposit)
  const canMove = Boolean(first && second && (hasPool || isNew))

  const scales = currencies.map((currency) =>
    getGateScale(hasPool && currency ? Number(pair.reserveOf(currency.wrapped).toExact()) : undefined),
  )
  const [firstOpening, secondOpening] = amounts.map((amount, i) =>
    canMove && amount ? getOpening(Number(amount.toExact()), scales[i]) : 0,
  )

  const change = PRICE_CHANGES[priceStep]
  const pricedFirst = Boolean(first && second && isPricedFirst(first, second))
  // The scene asks about the first token, whichever of the two the control is about.
  const ratio = pricedFirst ? getPriceRatio(change) : 1 / getPriceRatio(change)

  const sample = useMemo<SampleTrade | null>(
    () =>
      hasDeposit && firstAmount && secondAmount
        ? getSampleTrade(pair, [firstAmount.wrapped, secondAmount.wrapped])
        : null,
    [hasDeposit, pair, firstAmount, secondAmount],
  )

  // The test plays the deposit it was started with. Anything new ends it.
  const [run, setRun] = useState<{ id: number; deposit: string } | null>(null)
  const [phase, setPhase] = useState<TestPhase>(null)
  const deposit = `${first?.wrapped.address} ${second?.wrapped.address} ${fields.join(' ')} ${priceStep}`
  const isRunning = run?.deposit === deposit
  const onPhase = useCallback((next: TestPhase) => {
    setPhase(next)
    if (next === null) setRun(null)
  }, [])
  const runId = isRunning ? run?.id : undefined

  // Numbers only: the pool is read again with every block, and the scene must rest when nothing changed.
  const impactBefore = sample?.before ?? null
  const impactAfter = sample?.after
  const test = useMemo<SampleTest | null>(
    () =>
      runId === undefined || impactAfter === undefined
        ? null
        : {
            key: String(runId),
            coinRadius: getCoinRadius(SAMPLE_SHARE),
            before: impactBefore === null ? null : getSampleReaction(impactBefore),
            after: getSampleReaction(impactAfter),
            levelBefore: getLevel(isNew, 0, [0, 0]),
          },
    [runId, impactBefore, impactAfter, isNew],
  )
  const radius = getDepositPondRadius(hasPool ? poolUsd : undefined)
  const target = useMemo<SpringsTarget>(() => {
    const openings: [number, number] = [firstOpening, secondOpening]
    const level = canMove ? getLevel(isNew, share, openings) : 0
    return {
      radius,
      openings,
      level: getLevelAfterLoss(level, getImpermanentLoss(ratio)),
      markLevel: level,
      openLilies: getOpenLilies(share),
      split: getSplit(ratio, openings, isNew),
      ratio: canMove ? ratio : 1,
      test,
    }
  }, [firstOpening, secondOpening, canMove, isNew, share, ratio, radius, test])

  const firstLogos = useCoinLogos(first)
  const secondLogos = useCoinLogos(second)
  // Without a token, the coin over its spring stays plain.
  const logosKey = [first ? firstLogos.join() : '', second ? secondLogos.join() : ''].join('|')
  const logos = useMemo<[string[], string[]]>(() => {
    const [a, b] = logosKey.split('|').map((list) => list.split(','))
    return [a, b]
  }, [logosKey])

  const waters = [FIRST_WATER, SECOND_WATER].map((colors) => (isDark ? colors.dark : colors.light).shallow)

  return (
    <StickyPanel aria-label={t('Your deposit as a pond')} style={{ width }}>
      <SpringsStage>
        {idle && (
          <Scene3DBoundary fallback={null} style={sceneBoxStyle} onFail={onFail}>
            <SpringsScene target={target} logos={logos} isDark={isDark} onPhase={onPhase} />
          </Scene3DBoundary>
        )}
        {([0, 1] as const).map((index) => {
          const currency = currencies[index]
          const opening = index ? secondOpening : firstOpening
          return (
            <GateSlider
              key={index}
              index={index}
              width={width}
              opening={opening}
              disabled={!canMove}
              hidden={phase === 'before'}
              label={t('Gate of the %symbol% spring', { symbol: currency?.symbol ?? '' })}
              valueText={fields[index] ? `${fields[index]} ${currency?.symbol}` : t('Shut')}
              onMove={(next) => {
                if (currency) onInput[index](getMovedAmount(next, opening, scales[index], currency.decimals))
              }}
            />
          )
        })}
        {phase && sample && (
          <Chip fontSize="12px" bold>
            {phase === 'before'
              ? t('Before your deposit: %impact% impact', { impact: formatImpact(sample.before ?? 0) })
              : t('After your deposit: %impact% impact', { impact: formatImpact(sample.after) })}
          </Chip>
        )}
      </SpringsStage>
      <div style={{ padding: 16 }}>
        <Text as="h2" bold>
          {first && second
            ? t('%pair% pool', { pair: `${first.symbol} / ${second.symbol}` })
            : t('Your deposit as a pond')}
        </Text>
        <Text fontSize="14px" mt="4px" aria-live="polite">
          {statusText}
        </Text>
        {canMove && first && second && priceStep !== TODAY && (
          <PriceChangeText first={first} second={second} step={priceStep} />
        )}
        {canMove && first && second && (
          <Facts>
            <Text as="dt" fontSize="14px" color="textSubtle">
              {t('In the pool')}
            </Text>
            <dd>
              {[first, second].map((currency, index) => (
                <Text key={currency.wrapped.address} fontSize="14px">
                  <Swatch $color={waters[index]} aria-hidden="true" />
                  {hasPool ? formatAmount(pair.reserveOf(currency.wrapped)) : 0} {currency.symbol}
                </Text>
              ))}
            </dd>
            {hasPool && poolUsd !== undefined && (
              <>
                <Text as="dt" fontSize="14px" color="textSubtle">
                  {t('Pool value')}
                </Text>
                <Text as="dd" fontSize="14px">
                  {t('about %value%', { value: formatUsd(poolUsd) })}
                </Text>
              </>
            )}
            <Text as="dt" fontSize="14px" color="textSubtle">
              {t('Your share')}
            </Text>
            <Text as="dd" fontSize="14px">
              {shareText}
            </Text>
          </Facts>
        )}
        {sample && (
          <>
            <Text fontSize="14px">
              {sample.before === null
                ? t('Test trade: selling %amount% %symbol% would have a price impact of %after%.', {
                    amount: formatAmount(sample.sold),
                    symbol: symbolOf(sample.sold),
                    after: formatImpact(sample.after),
                  })
                : t(
                    'Test trade: selling %amount% %symbol% has a price impact of %before% today, and %after% after your deposit.',
                    {
                      amount: formatAmount(sample.sold),
                      symbol: symbolOf(sample.sold),
                      before: formatImpact(sample.before),
                      after: formatImpact(sample.after),
                    },
                  )}
            </Text>
            {!reducedMotion && (
              <Button
                variant="secondary"
                scale="sm"
                mt="8px"
                mb="12px"
                width="100%"
                disabled={isRunning}
                onClick={() => setRun({ id: Date.now(), deposit })}
              >
                {t('Drop the test trade')}
              </Button>
            )}
          </>
        )}
        {canMove && (
          <Text fontSize="12px" color="textSubtle">
            {t(
              'A wider pond is a bigger pool. The first lily opens at a 0.01% share, and each one after it at about three times the share before.',
            )}
          </Text>
        )}
      </div>
    </StickyPanel>
  )
}

/** Without 3D the page has no pond, and reads nothing for it. */
const SpringsWith3D: React.FC<PanelProps> = (props) => {
  const capability = use3DCapability()
  const [failed, setFailed] = useState(false)
  const onFail = useCallback(() => setFailed(true), [])

  return capability === 'off' || failed ? null : (
    <Rail>
      <SpringsPanel {...props} onFail={onFail} />
    </Rail>
  )
}

/**
 * The form to add liquidity, with the deposit as two springs that feed the pool's pond on its right,
 * where the window has room for both. Everywhere else, and without 3D, only the form.
 */
const FormWithSprings: React.FC<{ springs: SpringsProps | null; children: React.ReactNode }> = ({
  springs,
  children,
}) => {
  const box = useRef<HTMLDivElement>(null)
  const room = useRoomBeside(box)

  return (
    <Beside ref={box}>
      {children}
      {EFFECTS_3D.springs && springs && room !== null && <SpringsWith3D {...springs} width={room} />}
    </Beside>
  )
}

export default FormWithSprings
