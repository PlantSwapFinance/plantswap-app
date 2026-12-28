import React, { lazy, useEffect, useMemo, useRef, useState } from 'react'
import styled from 'styled-components'
import { CloseIcon, IconButton, Text } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import useTheme from 'hooks/useTheme'
import { Scene3DBoundary } from 'components/Scene3D'
import Loading from 'components/Loading'
import TowerLabel from './TowerLabel'
import { FarmStat, FarmTower, FarmViewItem } from './types'

// three.js and the scene load only once the farm view is opened.
const FarmScene = lazy(() => import('./FarmScene'))

/** From this many towers on, labels show one short line until hovered or focused. */
const COMPACT_LABELS_FROM = 7
/** Room the detail panel takes on the right of the scene, in pixels. */
const PANEL_WIDTH = 400

const Stage = styled.div`
  position: relative;
  height: 66vh;
  min-height: 460px;
  max-height: 720px;
  margin-bottom: 32px;
  overflow: hidden;
  border-radius: ${({ theme }) => theme.radii.card};
  /* The sky and the meadow of the scene, for while it loads. */
  background: ${({ theme }) =>
    theme.isDark
      ? 'linear-gradient(180deg, #10231f 0%, #24503c 45%, #4b7a58 100%)'
      : 'linear-gradient(180deg, #8fd3ea 0%, #cdeec2 45%, #7fcb6a 100%)'};
`

const sceneBoxStyle: React.CSSProperties = { position: 'absolute', inset: 0 }

const Centered = styled.div`
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
`

const LabelLayer = styled.div`
  position: absolute;
  inset: 0;
  /* Lets the pointer through to the canvas everywhere but on the labels. */
  pointer-events: none;
`

const Hint = styled(Text)`
  position: absolute;
  left: 12px;
  bottom: 12px;
  z-index: 2;
  padding: 4px 10px;
  border-radius: 12px;
  background: ${({ theme }) => theme.card.background}d9;
  pointer-events: none;
`

const Panel = styled.aside`
  position: absolute;
  top: 12px;
  right: 12px;
  bottom: 12px;
  z-index: 4;
  width: ${PANEL_WIDTH - 24}px;
  overflow-y: auto;

  /* The card brings margins meant for the card grid. */
  > div:last-child {
    margin: 0;
    max-width: none;
  }
`

const PanelHeader = styled.div`
  display: flex;
  justify-content: flex-end;
  margin-bottom: 4px;

  button {
    background: ${({ theme }) => theme.card.background};
  }
`

const VisuallyHidden = styled.p`
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
`

export interface FarmViewProps {
  /** What the card and table views would show, already filtered and sorted. One tower each. */
  items: FarmViewItem[]
  /** Numbers for the billboard. */
  stats: FarmStat[]
  /** The stake UI of the selected item, usually the card the card view shows for it. */
  renderPanel: (id: number) => React.ReactNode
  /** Called when the 3D scene cannot run after all, so the page can show another view. */
  onUnavailable: () => void
}

/**
 * The "Farm" view of an earn page: every farm, garden or vertical garden is
 * a plot on a small 3D farm, in the valley of the page's header. This file holds everything that is not three.js
 * (labels, selection, the stake panel), so a page can import it without
 * pulling three.js into its chunk.
 */
const FarmView: React.FC<FarmViewProps> = ({ items, stats: givenStats, renderPanel, onUnavailable }) => {
  const { t } = useTranslation()
  const { isDark } = useTheme()
  const [hoveredId, setHoveredId] = useState<number | null>(null)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const labelElements = useRef(new Map<number, HTMLElement>())
  const closeButton = useRef<HTMLButtonElement>(null)

  // Pages build new arrays on every render. The scene only needs to hear
  // about it when something it draws has changed.
  const towersSignature = JSON.stringify(items.map((item) => item.tower))
  const towers = useMemo<FarmTower[]>(() => JSON.parse(towersSignature), [towersSignature])
  const statsSignature = JSON.stringify(givenStats)
  const stats = useMemo<FarmStat[]>(() => JSON.parse(statsSignature), [statsSignature])

  const hasSelection = selectedId !== null && items.some((item) => item.id === selectedId)

  // The selected item can leave the list (search, "staked only", live/finished).
  useEffect(() => {
    if (selectedId !== null && !hasSelection) setSelectedId(null)
  }, [selectedId, hasSelection])

  useEffect(() => {
    if (selectedId !== null) closeButton.current?.focus()
  }, [selectedId])

  const closePanel = () => {
    // Hand the focus back to the label that opened the panel.
    if (selectedId !== null) labelElements.current.get(selectedId)?.focus()
    setSelectedId(null)
  }

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape' && selectedId !== null) closePanel()
  }

  return (
    <Stage onKeyDown={handleKeyDown}>
      <Scene3DBoundary
        style={sceneBoxStyle}
        onFail={onUnavailable}
        fallback={
          <Centered>
            <Loading />
          </Centered>
        }
      >
        <FarmScene
          towers={towers}
          stats={stats}
          isDark={isDark}
          hoveredId={hoveredId}
          selectedId={selectedId}
          onHover={setHoveredId}
          onSelect={setSelectedId}
          labelElements={labelElements}
          panelWidth={hasSelection ? PANEL_WIDTH : 0}
        />
      </Scene3DBoundary>

      <VisuallyHidden>{stats.map((stat) => `${stat.label}: ${stat.value}`).join('. ')}</VisuallyHidden>

      <LabelLayer>
        {items.map((item) => {
          const { id } = item
          return (
            <TowerLabel
              key={id}
              item={item}
              expanded={hoveredId === id}
              compact={items.length >= COMPACT_LABELS_FROM}
              selected={selectedId === id}
              onSelect={() => setSelectedId(id)}
              onHoverChange={(hovered) => setHoveredId((current) => (hovered ? id : current === id ? null : current))}
              buttonRef={(element) => {
                if (element) labelElements.current.set(id, element)
                else labelElements.current.delete(id)
              }}
            />
          )
        })}
      </LabelLayer>

      <Hint fontSize="12px" color="textSubtle">
        {t('Drag to turn the farm. Select a tower to stake.')}
      </Hint>

      {hasSelection && selectedId !== null && (
        <Panel aria-label={t('Details')}>
          <PanelHeader>
            <IconButton ref={closeButton} variant="text" scale="sm" aria-label={t('Close')} onClick={closePanel}>
              <CloseIcon color="text" />
            </IconButton>
          </PanelHeader>
          {renderPanel(selectedId)}
        </Panel>
      )}
    </Stage>
  )
}

export default FarmView
