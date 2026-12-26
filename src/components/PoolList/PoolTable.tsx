import React, { useRef, useState } from 'react'
import styled from 'styled-components'
import { Button, ChevronDownIcon, ChevronUpIcon, Text, useMatchBreakpoints } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import useDelayedUnmount from 'hooks/useDelayedUnmount'
import { PANEL_ANIMATION_MS } from './ActionPanel'
import { BaseCell } from './cells'

const StyledTable = styled.div`
  border-radius: ${({ theme }) => theme.radii.card};

  background-color: ${({ theme }) => theme.card.background};
  > div:not(:last-child) {
    border-bottom: 2px solid ${({ theme }) => theme.colors.disabled};
  }
`

const StyledTableBorder = styled.div`
  border-radius: ${({ theme }) => theme.radii.card};
  background-color: ${({ theme }) => theme.colors.cardBorder};
  padding: 1px 1px 3px 1px;
  background-size: 400% 400%;
`

const ScrollButtonContainer = styled.div`
  display: flex;
  justify-content: center;
  padding-top: 5px;
  padding-bottom: 5px;
`

const PoolTable: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { t } = useTranslation()
  const tableRef = useRef<HTMLDivElement>(null)

  return (
    <StyledTableBorder>
      <StyledTable role="table" ref={tableRef}>
        {children}
        <ScrollButtonContainer>
          <Button variant="text" onClick={() => tableRef.current.scrollIntoView({ behavior: 'smooth' })}>
            {t('To Top')}
            <ChevronUpIcon color="primary" />
          </Button>
        </ScrollButtonContainer>
      </StyledTable>
    </StyledTableBorder>
  )
}

const StyledRow = styled.div`
  background-color: transparent;
  display: flex;
  cursor: pointer;
`

const ExpandCell = styled(BaseCell)`
  flex-direction: row;
  justify-content: flex-end;
  align-items: center;
  flex: 1;
  padding-right: 12px;
  padding-left: 0px;
  ${({ theme }) => theme.mediaQueries.md} {
    flex: 0 0 120px;
    padding-right: 32px;
    padding-left: 8px;
  }
`

const ExpandButton = styled.button<{ $expanded: boolean }>`
  display: flex;
  align-items: center;
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
  font-family: inherit;

  svg {
    height: 24px;
    transform: ${({ $expanded }) => ($expanded ? 'rotate(180deg)' : 'rotate(0)')};
  }
`

interface PoolTableRowProps {
  /** The cells. */
  children: React.ReactNode
  /** What opens under the row. */
  renderPanel: (expanded: boolean) => React.ReactNode
}

export const PoolTableRow: React.FC<PoolTableRowProps> = ({ children, renderPanel }) => {
  const { t } = useTranslation()
  const { isXs, isSm } = useMatchBreakpoints()
  const [expanded, setExpanded] = useState(false)
  const shouldRenderPanel = useDelayedUnmount(expanded, PANEL_ANIMATION_MS)
  const label = expanded ? t('Hide') : t('Details')

  return (
    <>
      <StyledRow role="row" onClick={() => setExpanded((prev) => !prev)}>
        {children}
        <ExpandCell role="cell">
          {/* The click bubbles to the row. The button is there for the keyboard and for screen readers. */}
          <ExpandButton type="button" aria-expanded={expanded} aria-label={label} $expanded={expanded}>
            {!isXs && !isSm && (
              <Text color="primary" bold>
                {label}
              </Text>
            )}
            <ChevronDownIcon color="primary" />
          </ExpandButton>
        </ExpandCell>
      </StyledRow>
      {shouldRenderPanel && renderPanel(expanded)}
    </>
  )
}

export default PoolTable
