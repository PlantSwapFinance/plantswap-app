import React from 'react'
import styled, { css, keyframes } from 'styled-components'
import { Box } from '@plantswap/uikit'

/** How long the panel takes to open or close. The row keeps it mounted that long. */
export const PANEL_ANIMATION_MS = 300

const expandAnimation = keyframes`
  from {
    max-height: 0px;
  }
  to {
    max-height: 700px;
  }
`

const collapseAnimation = keyframes`
  from {
    max-height: 700px;
  }
  to {
    max-height: 0px;
  }
`

const StyledActionPanel = styled.div<{ $expanded: boolean }>`
  animation: ${({ $expanded }) => css`
    ${$expanded ? expandAnimation : collapseAnimation} ${PANEL_ANIMATION_MS}ms linear forwards
  `};
  overflow: hidden;
  background: ${({ theme }) => theme.colors.dropdown};
  display: flex;
  flex-direction: column-reverse;
  justify-content: center;
  padding: 12px;

  ${({ theme }) => theme.mediaQueries.lg} {
    flex-direction: row;
    padding: 16px 32px;
  }
`

const Actions = styled.div`
  display: flex;
  flex-direction: column;

  ${({ theme }) => theme.mediaQueries.sm} {
    flex-direction: row;
    align-items: center;
    flex-grow: 1;
    flex-basis: 0;
  }
`

const InfoSection = styled(Box)`
  flex-grow: 0;
  flex-shrink: 0;
  flex-basis: auto;
  padding: 8px 8px;
  ${({ theme }) => theme.mediaQueries.lg} {
    padding: 0;
    flex-basis: 230px;
  }
`

interface ActionPanelProps {
  expanded: boolean
  /** The rows and links beside the actions. */
  info: React.ReactNode
  /** The harvest and stake boxes. */
  children: React.ReactNode
}

/** What opens under a table row. */
const ActionPanel: React.FC<ActionPanelProps> = ({ expanded, info, children }) => (
  <StyledActionPanel $expanded={expanded}>
    <InfoSection>{info}</InfoSection>
    <Actions>{children}</Actions>
  </StyledActionPanel>
)

/** One box of actions in the panel. */
export const ActionContainer = styled.div<{ $height?: string }>`
  padding: 16px;
  border: 2px solid ${({ theme }) => theme.colors.input};
  border-radius: 16px;
  flex-grow: 1;
  flex-basis: 0;
  margin-bottom: 16px;

  ${({ theme }) => theme.mediaQueries.sm} {
    margin-left: 12px;
    margin-right: 12px;
    margin-bottom: 0;
    height: ${({ $height = '130px' }) => $height};
  }

  ${({ theme }) => theme.mediaQueries.xl} {
    margin-left: 32px;
    margin-right: 0;
  }
`

export const ActionTitles = styled.div`
  font-weight: 600;
  font-size: 12px;
`

export const ActionContent = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
`

export default ActionPanel
