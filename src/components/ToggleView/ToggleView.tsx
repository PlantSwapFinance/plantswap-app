import React from 'react'
import styled from 'styled-components'
import { ListViewIcon, CardViewIcon, FarmHouseIcon, IconButton } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import { ViewMode } from './viewMode'

export { ViewMode }

interface ToggleViewProps {
  viewMode: ViewMode
  onToggle: (mode: ViewMode) => void
  /** Optional className applied to the outer container for layout overrides. */
  className?: string
  /**
   * Optional id prefix forwarded to the underlying IconButtons.
   * Produces `${id}CardView` and `${id}TableView` to mirror the
   * `clickPool*` / `clickGarden*` analytics hooks used historically.
   */
  id?: string
  /**
   * Offers the 3D farm view as a third option. Pass it only where the page
   * renders that view; see `useFarmViewAvailable`.
   */
  showFarm?: boolean
}

const Container = styled.div`
  margin-left: -8px;

  ${({ theme }) => theme.mediaQueries.sm} {
    margin-left: 0;
  }
`

const ToggleView: React.FC<ToggleViewProps> = ({ viewMode, onToggle, className, id, showFarm = false }) => {
  const { t } = useTranslation()
  const views = [
    { mode: ViewMode.CARD, name: 'CardView', label: t('Card view'), Icon: CardViewIcon },
    { mode: ViewMode.TABLE, name: 'TableView', label: t('Table view'), Icon: ListViewIcon },
  ]
  if (showFarm) views.push({ mode: ViewMode.FARM, name: 'FarmView', label: t('Farm view'), Icon: FarmHouseIcon })

  return (
    <Container className={className}>
      {views.map(({ mode, name, label, Icon }) => {
        const isActive = viewMode === mode
        return (
          <IconButton
            key={mode}
            variant="text"
            scale="sm"
            id={id && `${id}${name}`}
            aria-label={label}
            title={label}
            aria-pressed={isActive}
            onClick={() => {
              if (!isActive) onToggle(mode)
            }}
          >
            <Icon color={isActive ? 'primary' : 'textDisabled'} />
          </IconButton>
        )
      })}
    </Container>
  )
}

export default ToggleView
