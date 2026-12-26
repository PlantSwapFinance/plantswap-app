import React from 'react'
import { useLocation } from 'react-router-dom'
import styled from 'styled-components'
import { Text, Toggle } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import PoolTabButtons from 'components/PoolTabButtons'
import ToggleView, { ViewMode } from 'components/ToggleView'

const StakedOnly = styled.label`
  display: flex;
  align-items: center;
  margin-left: 10px;
  cursor: pointer;

  ${Text} {
    margin-left: 8px;
  }
`

const Wrapper = styled.div`
  flex-wrap: wrap;
  justify-content: space-between;
  display: flex;
  align-items: center;
  width: 100%;

  > * {
    padding: 8px 0px;
  }

  ${({ theme }) => theme.mediaQueries.sm} {
    justify-content: flex-start;
    width: auto;

    > * {
      padding: 0;
    }
  }
`

const StyledToggleView = styled(ToggleView)`
  ${({ theme }) => theme.mediaQueries.sm} {
    margin-right: 16px;
  }
`

interface PoolListTabsProps {
  stakedOnly: boolean
  setStakedOnly: (stakedOnly: boolean) => void
  hasStakeInFinishedPools: boolean
  viewMode: ViewMode
  setViewMode: (mode: ViewMode) => void
  farmViewAvailable: boolean
}

/** The switches above a pool list: view, staked only, and live or finished. */
const PoolListTabs: React.FC<PoolListTabsProps> = ({
  stakedOnly,
  setStakedOnly,
  hasStakeInFinishedPools,
  viewMode,
  setViewMode,
  farmViewAvailable,
}) => {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const basePath = pathname.replace(/\/(history|archived)$/, '')

  return (
    <Wrapper>
      <StyledToggleView id="clickPool" viewMode={viewMode} onToggle={setViewMode} showFarm={farmViewAvailable} />
      <StakedOnly>
        <Toggle checked={stakedOnly} onChange={() => setStakedOnly(!stakedOnly)} scale="sm" />
        <Text>{t('Staked only')}</Text>
      </StakedOnly>
      <PoolTabButtons basePath={basePath} hasStakeInFinishedPools={hasStakeInFinishedPools} />
    </Wrapper>
  )
}

export default PoolListTabs
