import React, { useCallback } from 'react'
import styled from 'styled-components'
import { Text } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import type { Hotspots } from './hotspots'
import type { LandAmount, LandPosition } from './landModel'

export const formatAmounts = (amounts: LandAmount[]): string =>
  amounts.map(({ text, symbol }) => `${text} ${symbol}`).join(' + ')

const Label = styled.span`
  position: absolute;
  left: 50%;
  bottom: 100%;
  transform: translateX(-50%);
  padding: 8px 12px;
  border-radius: 12px;
  background: ${({ theme }) => theme.colors.background};
  box-shadow: ${({ theme }) => theme.card.boxShadow};
  text-align: center;
  white-space: nowrap;
  opacity: 0;
  transition: opacity 0.15s;
  pointer-events: none;
`

/** The scene sets its place, its size and whether it shows. */
const Spot = styled.button`
  position: absolute;
  left: 0;
  top: 0;
  visibility: hidden;
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
  pointer-events: auto;

  &:disabled {
    cursor: default;
  }

  &:hover {
    z-index: 1;
  }

  &:hover ${Label} {
    opacity: 1;
  }
`

const keepFocus = (event: React.MouseEvent) => event.preventDefault()

interface LandHotspotProps {
  position: LandPosition
  hotspots: Hotspots
  disabled: boolean
  onHarvest: (origin: Element) => void
}

/**
 * Makes one crop of the scene clickable. For the mouse only: the row of the
 * same position in the panel has the same button for keyboards and screen
 * readers, so this one is hidden from both.
 */
const LandHotspot: React.FC<LandHotspotProps> = ({ position, hotspots, disabled, onHarvest }) => {
  const { t } = useTranslation()
  const { id, name, stake, rewards, canHarvest } = position

  const register = useCallback(
    (element: HTMLButtonElement | null) => {
      if (element) hotspots.current.set(id, element)
      else hotspots.current.delete(id)
    },
    [hotspots, id],
  )

  return (
    <Spot
      ref={register}
      type="button"
      tabIndex={-1}
      aria-hidden="true"
      disabled={disabled}
      onMouseDown={keepFocus}
      onClick={(event) => onHarvest(event.currentTarget)}
    >
      <Label>
        <Text as="span" display="block" bold fontSize="14px">
          {name}
        </Text>
        <Text as="span" display="block" fontSize="12px" color="textSubtle">
          {`${t('Staked')}: ${formatAmounts([stake])}`}
        </Text>
        {canHarvest && (
          <Text as="span" display="block" fontSize="12px">
            {`${t('Harvest')}: ${formatAmounts(rewards)}`}
          </Text>
        )}
      </Label>
    </Spot>
  )
}

export default LandHotspot
