import React, { lazy, useEffect, useMemo, useRef, useState } from 'react'
import styled from 'styled-components'
import { CloseIcon, IconButton, Text } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import { Scene3DBoundary } from 'components/Scene3D'
import Loading from 'components/Loading'
import { VerticalGarden } from 'state/types'
import { usePriceCakeBusd, usePricePlantBusd } from 'state/farms/hooks'
import { getVerticalGardenAprs } from '../../helpers'
import VerticalGardenCard from '../VerticalGardenCard'
import TowerLabel from './TowerLabel'
import { getTotalStakedUsd, toFarmTower } from './towerData'
import { FarmStat, FarmTower } from './types'

// three.js and the scene load only once the farm view is opened.
const FarmScene = lazy(() => import('./FarmScene'))

/** From this many towers on, labels show one short line until hovered or focused. */
const COMPACT_LABELS_FROM = 7
/** Room the detail panel takes on the right of the scene, in pixels. */
const PANEL_WIDTH = 400

const Stage = styled.div`
  position: relative;
  height: 70vh;
  min-height: 480px;
  max-height: 780px;
  margin-bottom: 32px;
  overflow: hidden;
  border-radius: ${({ theme }) => theme.radii.card};
  background: ${({ theme }) =>
    theme.isDark
      ? 'linear-gradient(180deg, #152a3d 0%, #1c3a2c 100%)'
      : 'linear-gradient(180deg, #cdeeff 0%, #eefbe6 100%)'};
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
  left: 16px;
  bottom: 12px;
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

const formatUsd = (value: number, maximumFractionDigits: number) =>
  `$${value.toLocaleString(undefined, { maximumFractionDigits })}`

export interface FarmViewProps {
  /** The gardens the card and table views would show, already filtered and sorted. */
  verticalGardens: VerticalGarden[]
  account: string
  /** Called when the 3D scene cannot run after all, so the page can show another view. */
  onUnavailable: () => void
}

/**
 * The "Farm" view of the Vertical Gardens page: every garden is a tower on a
 * small 3D farm. This file holds everything that is not three.js (labels,
 * selection, the stake panel), so the page can import it without pulling
 * three.js into its chunk.
 */
const FarmView: React.FC<FarmViewProps> = ({ verticalGardens, account, onUnavailable }) => {
  const { t } = useTranslation()
  const plantPrice = usePricePlantBusd()
  const cakePrice = usePriceCakeBusd()
  const [hoveredId, setHoveredId] = useState<number | null>(null)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const labelElements = useRef(new Map<number, HTMLElement>())
  const closeButton = useRef<HTMLButtonElement>(null)

  // The page builds a new array on every render. The scene only needs to
  // hear about it when something it draws has changed.
  const towersSignature = JSON.stringify(verticalGardens.map(toFarmTower))
  const towers = useMemo<FarmTower[]>(() => JSON.parse(towersSignature), [towersSignature])

  const aprs = verticalGardens.map((verticalGarden) => getVerticalGardenAprs(verticalGarden, plantPrice, cakePrice))

  const plantPriceNumber = plantPrice.toNumber()
  const totalStakedUsd = verticalGardens.reduce((sum, verticalGarden) => sum + getTotalStakedUsd(verticalGarden), 0)
  const highestApr = verticalGardens.reduce((highest, verticalGarden, i) => {
    if (verticalGarden.isFinished) return highest
    return Math.max(highest, aprs[i].rewardTokenApr.plus(aprs[i].plantTokenApr).toNumber())
  }, 0)

  const statsSignature = JSON.stringify(
    [
      plantPriceNumber > 0 && { label: t('PLANT price'), value: formatUsd(plantPriceNumber, 4) },
      totalStakedUsd > 0 && { label: t('Total value staked'), value: formatUsd(totalStakedUsd, 0) },
      highestApr > 0 && Number.isFinite(highestApr) && { label: t('Highest APR'), value: `${highestApr.toFixed(2)}%` },
    ].filter(Boolean),
  )
  const stats = useMemo<FarmStat[]>(() => {
    const available: FarmStat[] = JSON.parse(statsSignature)
    return available.length > 0 ? available : [{ label: 'PlantSwap', value: t('Vertical Gardens') }]
  }, [statsSignature, t])

  const selectedGarden =
    selectedId === null ? undefined : verticalGardens.find((verticalGarden) => verticalGarden.vgId === selectedId)

  // The selected garden can leave the list (search, "staked only", live/finished).
  useEffect(() => {
    if (selectedId !== null && !selectedGarden) setSelectedId(null)
  }, [selectedId, selectedGarden])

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
          hoveredId={hoveredId}
          selectedId={selectedId}
          onHover={setHoveredId}
          onSelect={setSelectedId}
          labelElements={labelElements}
          panelWidth={selectedGarden ? PANEL_WIDTH : 0}
        />
      </Scene3DBoundary>

      <VisuallyHidden>{stats.map((stat) => `${stat.label}: ${stat.value}`).join('. ')}</VisuallyHidden>

      <LabelLayer>
        {verticalGardens.map((verticalGarden, i) => {
          const id = verticalGarden.vgId
          return (
            <TowerLabel
              key={id}
              verticalGarden={verticalGarden}
              rewardTokenApr={aprs[i].rewardTokenApr}
              plantTokenApr={aprs[i].plantTokenApr}
              expanded={hoveredId === id}
              compact={verticalGardens.length >= COMPACT_LABELS_FROM}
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
        {t('Drag to turn the farm. Select a garden to stake.')}
      </Hint>

      {selectedGarden && (
        <Panel aria-label={t('Garden details')}>
          <PanelHeader>
            <IconButton ref={closeButton} variant="text" scale="sm" aria-label={t('Close')} onClick={closePanel}>
              <CloseIcon color="text" />
            </IconButton>
          </PanelHeader>
          <VerticalGardenCard verticalGarden={selectedGarden} account={account} />
        </Panel>
      )}
    </Stage>
  )
}

export default FarmView
