import React, { useCallback } from 'react'
import styled from 'styled-components'
import { CogIcon, IconButton, Text, Toggle } from '@plantswap/uikit'
import SearchInput from 'components/SearchInput'
import Select from 'components/Select/Select'
import ToggleView, { ViewMode } from 'components/ToggleView'
import PoolTabButtons from 'components/PoolTabButtons'
import { useTranslation } from 'contexts/Localization'
import { FarmSortOption } from './types'

const ControlContainer = styled.div`
  display: flex;
  width: 100%;
  align-items: center;
  position: relative;

  justify-content: space-between;
  flex-direction: column;
  margin-bottom: 32px;

  ${({ theme }) => theme.mediaQueries.sm} {
    flex-direction: row;
    flex-wrap: wrap;
    padding: 16px 32px;
    margin-bottom: 0;
  }
`

const ToggleWrapper = styled.div`
  display: flex;
  align-items: center;
  margin-left: 10px;

  ${Text} {
    margin-left: 8px;
  }
`

const LabelWrapper = styled.div`
  > ${Text} {
    font-size: 12px;
  }
`

const FilterContainer = styled.div`
  display: flex;
  align-items: center;
  width: 100%;
  padding: 8px 0px;

  ${({ theme }) => theme.mediaQueries.sm} {
    width: auto;
    padding: 0;
  }
`

const ViewControls = styled.div`
  flex-wrap: wrap;
  justify-content: space-between;
  display: flex;
  align-items: center;
  width: 100%;

  > div {
    padding: 8px 0px;
  }

  ${({ theme }) => theme.mediaQueries.sm} {
    justify-content: flex-start;
    width: auto;

    > div {
      padding: 0;
    }
  }
`

interface FarmListControlsProps {
  isTokenOnly: boolean
  /** Route of the page, whose tabs are under it. */
  basePath: string
  /** Prefix of the ids of the view buttons. */
  toggleId: string
  viewMode: ViewMode
  onViewModeChange: (mode: ViewMode) => void
  showFarmView: boolean
  stakedOnly: boolean
  onStakedOnlyChange: (stakedOnly: boolean) => void
  hasStakeInFinished: boolean
  onSortChange: (sortOption: FarmSortOption) => void
  onSearch: (query: string) => void
  /** Opens the pool settings. Only passed for the owner of the contract. */
  onManage?: () => void
}

const FarmListControls: React.FC<FarmListControlsProps> = ({
  isTokenOnly,
  basePath,
  toggleId,
  viewMode,
  onViewModeChange,
  showFarmView,
  stakedOnly,
  onStakedOnlyChange,
  hasStakeInFinished,
  onSortChange,
  onSearch,
  onManage,
}) => {
  const { t } = useTranslation()

  const sortOptions: { label: string; value: FarmSortOption }[] = [
    { label: t('Hot'), value: 'hot' },
    { label: t('APR'), value: 'apr' },
    { label: t('Multiplier'), value: 'multiplier' },
    { label: t('Earned'), value: 'earned' },
    { label: t('Liquidity'), value: 'liquidity' },
  ]

  // Stable, as the input debounces per callback.
  const handleSearch = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => onSearch(event.target.value),
    [onSearch],
  )

  return (
    <ControlContainer>
      <ViewControls>
        <ToggleView id={toggleId} viewMode={viewMode} onToggle={onViewModeChange} showFarm={showFarmView} />
        <ToggleWrapper as="label">
          <Toggle checked={stakedOnly} onChange={() => onStakedOnlyChange(!stakedOnly)} scale="sm" />
          <Text> {t('Staked only')}</Text>
        </ToggleWrapper>
        <PoolTabButtons basePath={basePath} hasStakeInFinishedPools={hasStakeInFinished} />
      </ViewControls>
      <FilterContainer>
        <LabelWrapper>
          <Text textTransform="uppercase">{t('Sort by')}</Text>
          <Select options={sortOptions} onChange={(option) => onSortChange(option.value)} />
        </LabelWrapper>
        <LabelWrapper style={{ marginLeft: 16 }}>
          <Text textTransform="uppercase">{t('Search')}</Text>
          <SearchInput onChange={handleSearch} placeholder={isTokenOnly ? 'Search Gardens' : 'Search Farms'} />
        </LabelWrapper>
        {onManage && (
          <IconButton variant="secondary" onClick={onManage} mt="6px" ml="12px" aria-label={t('Manage')}>
            <CogIcon color="primary" width="14px" />
          </IconButton>
        )}
      </FilterContainer>
    </ControlContainer>
  )
}

export default FarmListControls
