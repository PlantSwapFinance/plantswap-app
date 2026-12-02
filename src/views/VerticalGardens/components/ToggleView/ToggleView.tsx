import React from 'react'
import styled from 'styled-components'
import { ListViewIcon, CardViewIcon, FarmHouseIcon, IconButton } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'

export enum ViewMode {
  TABLE = 'TABLE',
  CARD = 'CARD',
  FARM = 'FARM',
}

interface ToggleViewProps {
  viewMode: ViewMode
  onToggle: (mode: ViewMode) => void
  /** Offers the 3D farm view. Left out where 3D cannot run or the screen is too small. */
  showFarm?: boolean
}

const Container = styled.div`
  margin-right: 0px;
  margin-left: -8px;

  ${({ theme }) => theme.mediaQueries.sm} {
    margin-left: 0;
    margin-right: 16px;
  }
`

const ToggleView: React.FunctionComponent<ToggleViewProps> = ({ viewMode, onToggle, showFarm = false }) => {
  const { t } = useTranslation()
  const handleToggle = (mode: ViewMode) => {
    if (viewMode !== mode) {
      onToggle(mode)
    }
  }

  return (
    <Container>
      <IconButton variant="text" scale="sm" id="clickPoolCardView" onClick={() => handleToggle(ViewMode.CARD)}>
        <CardViewIcon color={viewMode === ViewMode.CARD ? 'primary' : 'textDisabled'} />
      </IconButton>
      <IconButton variant="text" scale="sm" id="clickPoolTableView" onClick={() => handleToggle(ViewMode.TABLE)}>
        <ListViewIcon color={viewMode === ViewMode.TABLE ? 'primary' : 'textDisabled'} />
      </IconButton>
      {showFarm && (
        <IconButton
          variant="text"
          scale="sm"
          id="clickPoolFarmView"
          aria-label={t('Farm view')}
          title={t('Farm view')}
          aria-pressed={viewMode === ViewMode.FARM}
          onClick={() => handleToggle(ViewMode.FARM)}
        >
          <FarmHouseIcon color={viewMode === ViewMode.FARM ? 'primary' : 'textDisabled'} />
        </IconButton>
      )}
    </Container>
  )
}

export default ToggleView
