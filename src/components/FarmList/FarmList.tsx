import React from 'react'
import { EndPage, Flex } from '@plantswap/uikit'
import FarmView from 'components/FarmView/FarmView'
import useFarmViewAvailable from 'components/FarmView/useFarmViewAvailable'
import FlexLayout from 'components/Layout/Flex'
import Page from 'components/Layout/Page'
import Loading from 'components/Loading'
import LowBnbBalanceNotice from 'components/LowBnbBalanceNotice'
import { ViewMode } from 'components/ToggleView'
import { useTranslation } from 'contexts/Localization'
import useMasterGardenerOwner from 'hooks/useMasterGardenerOwner'
import useViewMode from 'hooks/useViewMode'
import FarmCard from './FarmCard/FarmCard'
import FarmListControls from './FarmListControls'
import FarmTable from './FarmTable/FarmTable'
import { getFarmViewStats, toFarmViewItem } from './farmViewItems'
import { FarmWithStakedValue } from './types'
import useFarmList from './useFarmList'

interface FarmListProps {
  /**
   * Which pools of the MasterGardener to list: the gardens, which stake a single token, or the
   * farms, which stake the LP token of a pair.
   */
  isTokenOnly: boolean
  /** Opens the pool settings, offered to the owner of the contract. */
  onManage: () => void
}

const FARMS_PAGE = { basePath: '/farms', viewStorageKey: 'plant_farm_view', toggleId: 'clickFarm' }
const GARDENS_PAGE = { basePath: '/gardens', viewStorageKey: 'plant_garden_view', toggleId: 'clickGarden' }

/** Everything under the header of the Farms and Gardens pages: filters, and the farms as cards, a table or in 3D. */
const FarmList: React.FC<FarmListProps> = ({ isTokenOnly, onManage }) => {
  const { t } = useTranslation()
  const { basePath, viewStorageKey, toggleId } = isTokenOnly ? GARDENS_PAGE : FARMS_PAGE
  const { available: farmViewAvailable, markUnavailable: markFarmViewUnavailable } = useFarmViewAvailable()
  // The view on show is in the URL (?view=card, list or 3d); a 3D choice shows the cards where 3D is not on offer.
  const [viewMode, setViewMode] = useViewMode({ localStorageKey: viewStorageKey, farmAvailable: farmViewAvailable })
  const { isOwner } = useMasterGardenerOwner()
  const {
    farms,
    loadMoreRef,
    isLive,
    plantPrice,
    userDataReady,
    hasStakeInFinished,
    stakedOnly,
    setStakedOnly,
    setQuery,
    setSortOption,
  } = useFarmList(isTokenOnly)

  const renderCard = (farm: FarmWithStakedValue) => (
    <FarmCard key={farm.pid} farm={farm} plantPrice={plantPrice} isLive={isLive} userDataReady={userDataReady} />
  )

  const renderFarms = () => {
    if (viewMode === ViewMode.FARM) {
      return (
        <FarmView
          items={farms.map((farm) => toFarmViewItem(farm, isLive, t))}
          stats={getFarmViewStats(farms, plantPrice, isLive, isTokenOnly ? t('Garden') : t('Farms'), t)}
          renderPanel={(pid) => {
            const farm = farms.find((candidate) => candidate.pid === pid)
            return farm ? renderCard(farm) : null
          }}
          onUnavailable={markFarmViewUnavailable}
        />
      )
    }
    if (viewMode === ViewMode.TABLE && farms.length > 0) {
      return <FarmTable farms={farms} plantPrice={plantPrice} isLive={isLive} userDataReady={userDataReady} />
    }
    return <FlexLayout>{farms.map(renderCard)}</FlexLayout>
  }

  return (
    <Page>
      <FarmListControls
        isTokenOnly={isTokenOnly}
        basePath={basePath}
        toggleId={toggleId}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        showFarmView={farmViewAvailable}
        stakedOnly={stakedOnly}
        onStakedOnlyChange={setStakedOnly}
        hasStakeInFinished={hasStakeInFinished}
        onSortChange={setSortOption}
        onSearch={setQuery}
        onManage={isOwner ? onManage : undefined}
      />
      <LowBnbBalanceNotice mb="24px" />
      {renderFarms()}
      {!userDataReady && stakedOnly && (
        <Flex justifyContent="center">
          <Loading />
        </Flex>
      )}
      <div ref={loadMoreRef} />
      <EndPage />
    </Page>
  )
}

export default FarmList
