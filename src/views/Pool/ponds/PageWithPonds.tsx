import React, { lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import styled from 'styled-components'
import type { Pair, Token } from '@pancakeswap/sdk'
import { Tag, Text } from '@plantswap/uikit'
import { EFFECTS_3D } from 'config/constants/effects'
import { useTranslation } from 'contexts/Localization'
import use3DCapability from 'hooks/use3DCapability'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import { usePair } from 'hooks/usePairs'
import useTheme from 'hooks/useTheme'
import { toV2LiquidityToken } from 'state/user/hooks'
import { unwrappedToken } from 'utils/wrappedCurrency'
import { getOpenLilies, getSharePondRadius } from 'components/Pond/lilies'
import { Beside, Rail, Stage, StickyPanel, formatShare, sceneBoxStyle, useIdle } from 'components/Pond/panel'
import usePoolShare from 'components/Pond/usePoolShare'
import usePoolUsd from 'components/Pond/usePoolUsd'
import useRoomBeside from 'components/Pond/useRoomBeside'
import { Scene3DBoundary } from 'components/Scene3D'
import { FarmLpPosition, getFarmPairTokens } from '../hooks/useFarmLpPositions'
import { CELL, EXAMPLE_SHARE, MAX_PONDS, PondPosition, getGrid, getPondPositions } from './pondsModel'
import type { SmallPond } from './PondsScene'

// three.js and the scene stay out of the first load of /liquidity.
const PondsScene = lazy(() => import('./PondsScene'))

const Cells = styled.div<{ $columns: number }>`
  position: absolute;
  inset: 0;
  display: grid;
  grid-template-columns: repeat(${({ $columns }) => $columns}, 1fr);
  grid-auto-rows: 1fr;
`

const PondButton = styled.button`
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: center;
  min-width: 0;
  padding: 0 4px 8px;
  border: 0;
  border-radius: 16px;
  background: transparent;
  font-family: inherit;
  text-align: center;
  cursor: pointer;

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.primary};
    outline-offset: -4px;
  }
`

const EXAMPLE: SmallPond[] = [
  { id: 'example', radius: getSharePondRadius(undefined), openLilies: getOpenLilies(EXAMPLE_SHARE) },
]

export interface PondsProps {
  /** Pools the wallet holds LP tokens of. */
  pairs: Pair[]
  farmPositions: FarmLpPosition[]
  isLoading: boolean
  /** Opens a position's card in the list. */
  onOpen: (position: PondPosition) => void
}

interface PondOfPositionProps {
  position: PondPosition
  onLook: (pond: SmallPond) => void
  onActive: (id: string | null) => void
  onOpen: (position: PondPosition) => void
}

/** The button over one pond. It reads the pool, and tells the scene how to draw it. */
const PondOfPosition: React.FC<PondOfPositionProps> = ({ position, onLook, onActive, onOpen }) => {
  const { t } = useTranslation()
  const { id, tokens, staked } = position
  const [, pair] = usePair(...tokens)
  const liquidityToken = useMemo(() => toV2LiquidityToken(tokens), [tokens])
  const share = usePoolShare(liquidityToken, staked)
  const radius = getSharePondRadius(usePoolUsd(pair))
  const openLilies = getOpenLilies(share ?? 0)

  useEffect(() => onLook({ id, radius, openLilies }), [onLook, id, radius, openLilies])

  return (
    <PondButton
      type="button"
      onClick={() => onOpen(position)}
      onMouseEnter={() => onActive(id)}
      onMouseLeave={() => onActive(null)}
      onFocus={() => onActive(id)}
      onBlur={() => onActive(null)}
    >
      <Text as="span" bold fontSize="14px">
        {tokens.map((token: Token) => unwrappedToken(token).symbol).join(' / ')}
      </Text>
      <Text as="span" fontSize="12px">
        {share === undefined ? t('Loading') : t('%share% of the pool', { share: formatShare(share) })}
      </Text>
    </PondButton>
  )
}

interface PanelProps extends PondsProps {
  width: number
}

const PondsPanel: React.FC<PanelProps & { onFail: () => void }> = ({
  pairs,
  farmPositions,
  isLoading,
  onOpen,
  width,
  onFail,
}) => {
  const { t } = useTranslation()
  const { account, chainId } = useActiveWeb3React()
  const { isDark } = useTheme()
  const idle = useIdle()
  const [looks, setLooks] = useState<Record<string, SmallPond>>({})
  const [activeId, setActiveId] = useState<string | null>(null)
  const onLook = useCallback((pond: SmallPond) => setLooks((all) => ({ ...all, [pond.id]: pond })), [])

  const all = getPondPositions(pairs, farmPositions, ({ farm }) => getFarmPairTokens(chainId, farm))
  // The page makes new lists on every render. The ponds only change with what is in them.
  const key = all.map(({ id, staked, list }) => `${id}:${staked}:${list}`).join()
  const latest = useRef(all)
  latest.current = all
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const positions = useMemo(() => latest.current.slice(0, MAX_PONDS), [key])

  const hasPonds = Boolean(account) && positions.length > 0
  const ponds = useMemo(
    () =>
      hasPonds
        ? positions.map(({ id }) => looks[id] ?? { id, radius: getSharePondRadius(undefined), openLilies: 0 })
        : EXAMPLE,
    [hasPonds, positions, looks],
  )

  // Nothing to show yet, or only LP tokens of an older exchange version, which the list explains.
  if (account && !hasPonds && (isLoading || farmPositions.length > 0)) return null

  const { columns, rows } = getGrid(ponds.length)
  let text = t('Each pond is a pool you are in. Choose one to open its card.')
  if (!account) text = t('This pond is an example, not your liquidity. Connect your wallet to see your own.')
  else if (!hasPonds) text = t('You have no liquidity yet. This pond is an example of what it looks like.')

  return (
    <StickyPanel aria-label={t('Your liquidity as ponds')} style={{ width }}>
      <Stage style={{ aspectRatio: `${columns * CELL.width} / ${rows * CELL.height}` }}>
        {idle && (
          <Scene3DBoundary fallback={null} style={sceneBoxStyle} onFail={onFail}>
            <PondsScene ponds={ponds} activeId={activeId} isDark={isDark} />
          </Scene3DBoundary>
        )}
        <Cells $columns={columns}>
          {hasPonds ? (
            positions.map((position) => (
              <PondOfPosition
                key={position.id}
                position={position}
                onLook={onLook}
                onActive={setActiveId}
                onOpen={onOpen}
              />
            ))
          ) : (
            <div style={{ padding: 12 }}>
              <Tag variant="secondary" outline scale="sm">
                {t('Example')}
              </Tag>
            </div>
          )}
        </Cells>
      </Stage>
      <div style={{ padding: 16 }}>
        <Text as="h2" bold>
          {hasPonds ? t('Your liquidity as ponds') : t('Example: a %share% share of a pool', { share: '5%' })}
        </Text>
        <Text fontSize="14px" mt="4px">
          {text}
        </Text>
        {all.length > positions.length && hasPonds && (
          <Text fontSize="14px" mt="4px">
            {t('The list has %count% more.', { count: all.length - positions.length })}
          </Text>
        )}
        <Text fontSize="12px" color="textSubtle" mt="8px">
          {t('A wider pond is a bigger pool. More open lilies are a bigger share of it.')}
        </Text>
      </div>
    </StickyPanel>
  )
}

/** Without 3D the page is what it was before the ponds, and reads nothing for them. */
const PondsWith3D: React.FC<PanelProps> = (props) => {
  const capability = use3DCapability()
  const [failed, setFailed] = useState(false)
  const onFail = useCallback(() => setFailed(true), [])

  return capability === 'off' || failed ? null : (
    <Rail>
      <PondsPanel {...props} onFail={onFail} />
    </Rail>
  )
}

/**
 * The list of someone's liquidity, with a small pond per position on its right where the window has
 * room for both. Everywhere else, and without 3D, only the list.
 */
const PageWithPonds: React.FC<{ ponds: PondsProps; children: React.ReactNode }> = ({ ponds, children }) => {
  const box = useRef<HTMLDivElement>(null)
  const room = useRoomBeside(box)

  return (
    <Beside ref={box}>
      {children}
      {EFFECTS_3D.positions && room !== null && <PondsWith3D {...ponds} width={room} />}
    </Beside>
  )
}

export default PageWithPonds
