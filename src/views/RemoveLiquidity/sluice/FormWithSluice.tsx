import React, { lazy, useCallback, useMemo, useRef, useState } from 'react'
import type { Currency, Pair, Percent } from '@pancakeswap/sdk'
import { Text } from '@plantswap/uikit'
import { EFFECTS_3D } from 'config/constants/effects'
import { useTranslation } from 'contexts/Localization'
import use3DCapability from 'hooks/use3DCapability'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import useTheme from 'hooks/useTheme'
import useCoinLogoPair from 'components/Logo/useCoinLogoPair'
import {
  Beside,
  Facts,
  Rail,
  Stage,
  StickyPanel,
  Swatch,
  formatShare,
  sceneBoxStyle,
  useIdle,
} from 'components/Pond/panel'
import { getSharePondRadius } from 'components/Pond/lilies'
import { FIRST_WATER, SECOND_WATER } from 'components/Pond/waterColors'
import usePoolShare from 'components/Pond/usePoolShare'
import usePoolUsd from 'components/Pond/usePoolUsd'
import useRoomBeside from 'components/Pond/useRoomBeside'
import { Scene3DBoundary } from 'components/Scene3D'
import { getRemainingShare, getSluiceTarget } from './sluiceModel'

// three.js and the scene stay out of the first load of /remove.
const SluiceScene = lazy(() => import('./SluiceScene'))

export interface SluiceProps {
  currencies: [Currency | undefined, Currency | undefined]
  /** The amounts to receive, and the part that is taken out, as the form shows them. */
  amounts: [string, string]
  percent: Percent
  percentText: string
  pair: Pair | null | undefined
}

interface PanelProps extends SluiceProps {
  width: number
}

const SluicePanel: React.FC<PanelProps & { onFail: () => void }> = ({
  currencies,
  amounts,
  percent,
  percentText,
  pair,
  width,
  onFail,
}) => {
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()
  const { isDark } = useTheme()
  const idle = useIdle()
  const radius = getSharePondRadius(usePoolUsd(pair))
  const share = usePoolShare(pair?.liquidityToken)
  const logos = useCoinLogoPair(...currencies)
  const [first, second] = currencies

  const isEmpty = share === 0
  const part = Number(percent.numerator) / Number(percent.denominator)
  const target = useMemo(
    () => (isEmpty ? { ...getSluiceTarget(radius, 0, 0), level: 0 } : getSluiceTarget(radius, share ?? 0, part)),
    [isEmpty, radius, share, part],
  )

  let statusText = t('Your liquidity is the pond. Move the slider to open the sluice.')
  if (!account) statusText = t('Connect your wallet to see what your liquidity holds.')
  else if (isEmpty) statusText = t('Your wallet holds no liquidity in this pool.')
  else if (part > 0) statusText = t('The sluice is open: both tokens leave the pond in the ratio of the pool.')

  const waters = [FIRST_WATER, SECOND_WATER].map((colors) => (isDark ? colors.dark : colors.light).shallow)
  return (
    <StickyPanel aria-label={t('Your liquidity as a pond')} style={{ width }}>
      <Stage style={{ aspectRatio: '1.05' }}>
        {idle && (
          <Scene3DBoundary fallback={null} style={sceneBoxStyle} onFail={onFail}>
            <SluiceScene target={target} logos={logos} isDark={isDark} />
          </Scene3DBoundary>
        )}
      </Stage>
      <div style={{ padding: 16 }}>
        <Text as="h2" bold>
          {first && second
            ? t('%pair% pool', { pair: `${first.symbol} / ${second.symbol}` })
            : t('Your liquidity as a pond')}
        </Text>
        <Text fontSize="14px" mt="4px" aria-live="polite">
          {statusText}
        </Text>
        {share !== undefined && share > 0 && (
          <Facts>
            <Text as="dt" fontSize="14px" color="textSubtle">
              {t('You take out')}
            </Text>
            <Text as="dd" fontSize="14px">
              {percentText}%
            </Text>
            <Text as="dt" fontSize="14px" color="textSubtle">
              {t('In the buckets')}
            </Text>
            <dd>
              {[first, second].map((currency, index) => (
                <Text key={currency?.symbol ?? index} fontSize="14px">
                  <Swatch $color={waters[index]} aria-hidden="true" />
                  {amounts[index] || 0} {currency?.symbol}
                </Text>
              ))}
            </dd>
            <Text as="dt" fontSize="14px" color="textSubtle">
              {t('Your share')}
            </Text>
            <Text as="dd" fontSize="14px">
              {part > 0
                ? t('%before%, then %after%', {
                    before: formatShare(share),
                    after: part < 1 ? formatShare(getRemainingShare(share, part)) : '0%',
                  })
                : formatShare(share)}
            </Text>
          </Facts>
        )}
        {account && share !== undefined && share > 0 && (
          <Text fontSize="12px" color="textSubtle">
            {t('A wider pond is a bigger pool. The open lilies show the share of it that stays yours.')}
          </Text>
        )}
      </div>
    </StickyPanel>
  )
}

/** Without 3D the page is what it was before the pond, and reads nothing for it. */
const SluiceWith3D: React.FC<PanelProps> = (props) => {
  const capability = use3DCapability()
  const [failed, setFailed] = useState(false)
  const onFail = useCallback(() => setFailed(true), [])

  return capability === 'off' || failed ? null : (
    <Rail>
      <SluicePanel {...props} onFail={onFail} />
    </Rail>
  )
}

/**
 * The form to remove liquidity, with a pond on its right whose sluice opens with the slider, where the
 * window has room for both. Everywhere else, and without 3D, only the form.
 */
const FormWithSluice: React.FC<{ sluice: SluiceProps; children: React.ReactNode }> = ({ sluice, children }) => {
  const box = useRef<HTMLDivElement>(null)
  const room = useRoomBeside(box)

  return (
    <Beside ref={box}>
      {children}
      {EFFECTS_3D.sluice && room !== null && <SluiceWith3D {...sluice} width={room} />}
    </Beside>
  )
}

export default FormWithSluice
