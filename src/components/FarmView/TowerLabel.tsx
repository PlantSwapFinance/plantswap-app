import React from 'react'
import styled from 'styled-components'
import { Text } from '@plantswap/uikit'
import { FarmViewItem } from './types'

const LabelButton = styled.button<{ $expanded: boolean; $finished: boolean; $compact: boolean }>`
  position: absolute;
  top: 0;
  left: 0;
  /* Shown once the scene has placed it over its tower. */
  visibility: hidden;
  will-change: transform;
  z-index: ${({ $expanded }) => ($expanded ? 3 : 1)};
  pointer-events: auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: ${({ $compact }) => ($compact ? '2px 8px' : '6px 12px')};
  border: 1px solid ${({ theme }) => theme.colors.cardBorder};
  border-radius: 12px;
  background: ${({ theme }) => theme.card.background};
  box-shadow: 0px 2px 8px rgba(25, 19, 38, 0.18);
  opacity: ${({ $finished, $expanded }) => ($finished && !$expanded ? 0.8 : 1)};
  font-family: inherit;
  text-align: center;
  white-space: nowrap;
  cursor: pointer;

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.secondary};
    outline-offset: 2px;
  }
`

const Details = styled.dl`
  display: grid;
  grid-template-columns: auto auto;
  gap: 2px 12px;
  margin: 6px 0 0;
  padding-top: 6px;
  border-top: 1px solid ${({ theme }) => theme.colors.cardBorder};
  text-align: left;

  dd {
    margin: 0;
    text-align: right;
  }
`

export interface TowerLabelProps {
  item: FarmViewItem
  /** Shows the detail rows. */
  expanded: boolean
  /** One short line until expanded, for farms with too many towers to fit full labels. */
  compact: boolean
  selected: boolean
  onSelect: () => void
  onHoverChange: (hovered: boolean) => void
  buttonRef: (element: HTMLButtonElement | null) => void
}

/**
 * The label floating above a tower. It is a real button, so every tower can
 * be reached and opened from the keyboard, and it carries the same numbers
 * as the card of what the tower stands for.
 */
const TowerLabel: React.FC<TowerLabelProps> = ({
  item,
  expanded,
  compact,
  selected,
  onSelect,
  onHoverChange,
  buttonRef,
}) => {
  const { title, subtitle, compactText, stakeText, details, tower } = item
  const { isFinished } = tower
  const isCompact = compact && !expanded
  let compactColor = 'text'
  if (isFinished) compactColor = 'textDisabled'
  else if (stakeText) compactColor = 'secondary'

  return (
    <LabelButton
      ref={buttonRef}
      type="button"
      $expanded={expanded}
      $finished={isFinished}
      $compact={isCompact}
      // The compact label drops most of the text, so the name spells it out.
      aria-label={[title, subtitle, stakeText].filter(Boolean).join(', ')}
      aria-pressed={selected}
      onClick={onSelect}
      onMouseEnter={() => onHoverChange(true)}
      onMouseLeave={() => onHoverChange(false)}
      onFocus={() => onHoverChange(true)}
      onBlur={() => onHoverChange(false)}
    >
      {isCompact ? (
        <Text bold fontSize="12px" color={compactColor}>
          {compactText}
        </Text>
      ) : (
        <>
          <Text bold fontSize="14px" color={isFinished ? 'textDisabled' : 'text'}>
            {title}
          </Text>
          <Text fontSize="12px" color="textSubtle">
            {subtitle}
          </Text>
          {stakeText && (
            <Text fontSize="12px" bold color="secondary">
              {stakeText}
            </Text>
          )}
        </>
      )}
      {expanded && details.length > 0 && (
        <Details>
          {details.map((detail) => (
            <React.Fragment key={detail.label}>
              <Text as="dt" fontSize="12px" color="textSubtle">
                {detail.label}
              </Text>
              <Text as="dd" fontSize="12px">
                {detail.value}
              </Text>
            </React.Fragment>
          ))}
        </Details>
      )}
    </LabelButton>
  )
}

export default TowerLabel
