import React, { useEffect, useCallback, useState, useMemo, useRef } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import BigNumber from 'bignumber.js'
import { Heading, RowType, Toggle, Text, Flex, EndPage, IconButton, CogIcon, useModal } from '@plantswap/uikit'
import { ChainId } from '@pancakeswap/sdk'
import styled from 'styled-components'
import FlexLayout from 'components/Layout/Flex'
import Page from 'components/Layout/Page'
import { useBlocksPerYear } from 'state/block/hooks'
import { useFarms, usePollFarmsData, usePricePlantBusd, usePriceCakeBusd } from 'state/farms/hooks'
import usePersistState from 'hooks/usePersistState'
import useViewMode from 'hooks/useViewMode'
import { Farm } from 'state/types'
import { useTranslation } from 'contexts/Localization'
import { getBalanceNumber } from 'utils/formatBalance'
import { getFarmApr } from 'utils/apr'
import { orderBy } from 'lodash'
import isArchivedPid from 'utils/farmHelpers'
import { latinise } from 'utils/latinise'
import { useWorldOn, useWorldOpening } from 'components/World'
import PageHeader from 'components/PageHeader'
import LowBnbBalanceNotice from 'components/LowBnbBalanceNotice'
import SearchInput from 'components/SearchInput'
import Select, { OptionProps } from 'components/Select/Select'
import Loading from 'components/Loading'
import ToggleView, { ViewMode } from 'components/ToggleView'
import FarmView from 'components/FarmView/FarmView'
import useFarmViewAvailable from 'components/FarmView/useFarmViewAvailable'
import PoolTabButtons from 'components/PoolTabButtons'
import FarmCard, { FarmWithStakedValue } from './components/FarmCard/FarmCard'
import Table from './components/FarmTable/FarmTable'
import { RowProps } from './components/FarmTable/Row'
import { DesktopColumnSchema } from './components/types'
import AddFarmsModal from './components/ManageFarmsModal'
import useActiveWeb3React from '../../hooks/useActiveWeb3React'
import useMasterGardenerOwner from '../../hooks/useMasterGardenerOwner'
import { getFarmViewStats, toFarmViewItem } from './farmViewItems'

export interface FarmsProps {
  tokenMode?: boolean
}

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

const IconButtonWrapper = styled.div`
  display: flex;
  padding-top: 6px;
  padding-left: 12px;
`

const NUMBER_OF_FARMS_VISIBLE = 12

const getDisplayApr = (plantRewardsApr?: number, lpRewardsApr?: number) => {
  if (plantRewardsApr && lpRewardsApr) {
    return (plantRewardsApr + lpRewardsApr).toLocaleString('en-US', { maximumFractionDigits: 2 })
  }
  if (plantRewardsApr) {
    return plantRewardsApr.toLocaleString('en-US', { maximumFractionDigits: 2 })
  }
  return null
}

const Farms: React.FC<FarmsProps> = (farmsProps) => {
  const { pathname } = useLocation()
  const { t } = useTranslation()
  const { data: farmsLP, userDataLoaded } = useFarms()
  const plantPrice = usePricePlantBusd()
  const blocksPerYear = useBlocksPerYear()
  const priceCake = usePriceCakeBusd()
  const [query, setQuery] = useState('')
  const { account } = useActiveWeb3React()
  const { available: farmViewAvailable, markUnavailable: markFarmViewUnavailable } = useFarmViewAvailable()
  // The view on show is in the URL (?view=card, list or 3d); a 3D choice shows the cards where 3D is not on offer.
  const [activeViewMode, setViewMode] = useViewMode({
    localStorageKey: 'plant_farm_view',
    farmAvailable: farmViewAvailable,
  })
  const [sortOption, setSortOption] = useState('hot')
  const chosenFarmsLength = useRef(0)
  const { tokenMode } = farmsProps

  const headerRef = useRef<HTMLDivElement>(null)
  useWorldOpening(headerRef)
  const worldOn = useWorldOn()

  const isArchived = pathname.includes('archived')
  const isInactive = pathname.includes('history')
  const isActive = !isInactive && !isArchived

  usePollFarmsData(isArchived)

  // Users with no wallet connected should see 0 as Earned amount
  // Connected users should see loading indicator until first userData has loaded
  const userDataReady = !account || (!!account && userDataLoaded)

  const [stakedOnly, setStakedOnly] = useState(!isActive)
  useEffect(() => {
    setStakedOnly(!isActive)
  }, [isActive])

  const activeFarms = farmsLP.filter(
    (farm) => !!farm.isTokenOnly === !!tokenMode && farm.multiplier !== '0X' && !isArchivedPid(farm.pid),
  )
  const inactiveFarms = farmsLP.filter(
    (farm) => !!farm.isTokenOnly === !!tokenMode && farm.multiplier === '0X' && !isArchivedPid(farm.pid),
  )
  const archivedFarms = farmsLP.filter((farm) => !!farm.isTokenOnly === !!tokenMode && isArchivedPid(farm.pid))

  const stakedOnlyFarms = activeFarms.filter(
    (farm) => farm.userData && new BigNumber(farm.userData.stakedBalance).isGreaterThan(0),
  )

  const stakedInactiveFarms = inactiveFarms.filter(
    (farm) => farm.userData && new BigNumber(farm.userData.stakedBalance).isGreaterThan(0),
  )

  const stakedArchivedFarms = archivedFarms.filter(
    (farm) => farm.userData && new BigNumber(farm.userData.stakedBalance).isGreaterThan(0),
  )

  const farmsList = useCallback(
    (farmsToDisplay: Farm[]): FarmWithStakedValue[] => {
      let farmsToDisplayWithAPR: FarmWithStakedValue[] = farmsToDisplay.map((farm) => {
        if (!farm.lpTotalInQuoteToken || !farm.quoteToken.busdPrice) {
          return farm
        }

        let totalLiquidity = new BigNumber(farm.lpTotalInQuoteToken).times(farm.quoteToken.busdPrice)
        if (priceCake && farm.quoteToken.symbol === 'CAKE') {
          totalLiquidity = new BigNumber(farm.lpTotalInQuoteToken).times(priceCake)
        }

        const { plantRewardsApr, lpRewardsApr } = isActive
          ? getFarmApr(
              new BigNumber(farm.poolWeight),
              plantPrice,
              totalLiquidity,
              farm.lpAddresses[ChainId.BSC],
              blocksPerYear,
            )
          : { plantRewardsApr: 0, lpRewardsApr: 0 }

        return { ...farm, apr: plantRewardsApr, lpRewardsApr, liquidity: totalLiquidity }
      })

      if (query) {
        const lowercaseQuery = latinise(query.toLowerCase())
        farmsToDisplayWithAPR = farmsToDisplayWithAPR.filter((farm: FarmWithStakedValue) => {
          return latinise(farm.lpSymbol.toLowerCase()).includes(lowercaseQuery)
        })
      }
      return farmsToDisplayWithAPR
    },
    [plantPrice, priceCake, query, isActive, blocksPerYear],
  )

  const handleChangeQuery = (event: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(event.target.value)
  }

  const loadMoreRef = useRef<HTMLDivElement>(null)

  const [numberOfFarmsVisible, setNumberOfFarmsVisible] = useState(NUMBER_OF_FARMS_VISIBLE)
  const [observerIsSet, setObserverIsSet] = useState(false)

  const chosenFarmsMemoized = useMemo(() => {
    let chosenFarms = []

    const sortFarms = (farms: FarmWithStakedValue[]): FarmWithStakedValue[] => {
      switch (sortOption) {
        case 'apr':
          return orderBy(farms, (farm: FarmWithStakedValue) => farm.apr + farm.lpRewardsApr, 'desc')
        case 'multiplier':
          return orderBy(
            farms,
            (farm: FarmWithStakedValue) => (farm.multiplier ? Number(farm.multiplier.slice(0, -1)) : 0),
            'desc',
          )
        case 'earned':
          return orderBy(
            farms,
            (farm: FarmWithStakedValue) => (farm.userData ? Number(farm.userData.earnings) : 0),
            'desc',
          )
        case 'liquidity':
          return orderBy(farms, (farm: FarmWithStakedValue) => Number(farm.liquidity), 'desc')
        default:
          return farms
      }
    }

    if (isActive) {
      chosenFarms = stakedOnly ? farmsList(stakedOnlyFarms) : farmsList(activeFarms)
    }
    if (isInactive) {
      chosenFarms = stakedOnly ? farmsList(stakedInactiveFarms) : farmsList(inactiveFarms)
    }
    if (isArchived) {
      chosenFarms = stakedOnly ? farmsList(stakedArchivedFarms) : farmsList(archivedFarms)
    }

    return sortFarms(chosenFarms).slice(0, numberOfFarmsVisible)
  }, [
    sortOption,
    activeFarms,
    farmsList,
    inactiveFarms,
    archivedFarms,
    isActive,
    isInactive,
    isArchived,
    stakedArchivedFarms,
    stakedInactiveFarms,
    stakedOnly,
    stakedOnlyFarms,
    numberOfFarmsVisible,
  ])

  chosenFarmsLength.current = chosenFarmsMemoized.length

  useEffect(() => {
    const showMoreFarms = (entries) => {
      const [entry] = entries
      if (entry.isIntersecting) {
        setNumberOfFarmsVisible((farmsCurrentlyVisible) => {
          if (farmsCurrentlyVisible <= chosenFarmsLength.current) {
            return farmsCurrentlyVisible + NUMBER_OF_FARMS_VISIBLE
          }
          return farmsCurrentlyVisible
        })
      }
    }

    if (!observerIsSet) {
      const loadMoreObserver = new IntersectionObserver(showMoreFarms, {
        rootMargin: '0px',
        threshold: 1,
      })
      loadMoreObserver.observe(loadMoreRef.current)
      setObserverIsSet(true)
    }
  }, [chosenFarmsMemoized, observerIsSet])

  const rowData = chosenFarmsMemoized.map((farm) => {
    const { token, quoteToken } = farm
    const tokenAddress = token.address
    const quoteTokenAddress = quoteToken.address
    const lpLabel = farm.lpSymbol && farm.lpSymbol.split(' ')[0].toUpperCase()

    const row: RowProps = {
      apr: {
        value: getDisplayApr(farm.apr, farm.lpRewardsApr),
        multiplier: farm.multiplier,
        lpLabel,
        tokenAddress,
        quoteTokenAddress,
        plantPrice,
        originalValue: farm.apr,
      },
      farm: {
        label: lpLabel,
        pid: farm.pid,
        token: farm.token,
        quoteToken: farm.quoteToken,
      },
      earned: {
        earnings: getBalanceNumber(new BigNumber(farm.userData.earnings)),
        pid: farm.pid,
      },
      liquidity: {
        liquidity: farm.liquidity,
      },
      multiplier: {
        multiplier: farm.multiplier,
      },
      details: farm,
    }

    return row
  })

  const renderContent = (): JSX.Element => {
    if (activeViewMode === ViewMode.FARM) {
      return (
        <FarmView
          items={chosenFarmsMemoized.map((farm) =>
            toFarmViewItem(farm, getDisplayApr(farm.apr, farm.lpRewardsApr), isActive, t),
          )}
          stats={getFarmViewStats(chosenFarmsMemoized, plantPrice, isActive, t('Farms'), t)}
          renderPanel={(pid) => {
            const farm = chosenFarmsMemoized.find((candidate) => candidate.pid === pid)
            return farm ? (
              <FarmCard
                farm={farm}
                displayApr={getDisplayApr(farm.apr, farm.lpRewardsApr)}
                plantPrice={plantPrice}
                account={account}
                removed={!isActive}
              />
            ) : null
          }}
          onUnavailable={markFarmViewUnavailable}
        />
      )
    }

    if (activeViewMode === ViewMode.TABLE && rowData.length) {
      const columnSchema = DesktopColumnSchema

      const columns = columnSchema.map((column) => ({
        id: column.id,
        name: column.name,
        label: column.label,
        sort: (a: RowType<RowProps>, b: RowType<RowProps>) => {
          switch (column.name) {
            case 'farm':
              return b.id - a.id
            case 'apr':
              if (a.original.apr.value && b.original.apr.value) {
                return Number(a.original.apr.value) - Number(b.original.apr.value)
              }

              return 0
            case 'earned':
              return a.original.earned.earnings - b.original.earned.earnings
            default:
              return 1
          }
        },
        sortable: column.sortable,
      }))

      return <Table data={rowData} columns={columns} userDataReady={userDataReady} />
    }

    return (
      <FlexLayout>
        <Routes>
          <Route
            index
            element={chosenFarmsMemoized.map((farm) => (
              <FarmCard
                key={farm.pid}
                farm={farm}
                displayApr={getDisplayApr(farm.apr, farm.lpRewardsApr)}
                plantPrice={plantPrice}
                account={account}
                removed={false}
              />
            ))}
          />
          <Route
            path="history"
            element={chosenFarmsMemoized.map((farm) => (
              <FarmCard
                key={farm.pid}
                farm={farm}
                displayApr={getDisplayApr(farm.apr, farm.lpRewardsApr)}
                plantPrice={plantPrice}
                account={account}
                removed
              />
            ))}
          />
          <Route
            path="archived"
            element={chosenFarmsMemoized.map((farm) => (
              <FarmCard
                key={farm.pid}
                farm={farm}
                displayApr={getDisplayApr(farm.apr, farm.lpRewardsApr)}
                plantPrice={plantPrice}
                account={account}
                removed
              />
            ))}
          />
        </Routes>
      </FlexLayout>
    )
  }

  const handleSortOptionChange = (option: OptionProps): void => {
    setSortOption(option.value)
  }

  const [onAddFarmModal] = useModal(<AddFarmsModal tokenMode={false} />)
  const { isOwner: isMasterGardenerOwner } = useMasterGardenerOwner()

  return (
    <>
      <div ref={headerRef}>
        <PageHeader background={worldOn ? 'transparent' : undefined}>
          <Flex justifyContent="space-between" flexDirection={['column', null, null, 'row']}>
            <Flex flex="1" flexDirection="column" mr={['8px', 0]}>
              <Heading as="h1" scale="xxl" color="secondary" mb="24px">
                {t('Farms')}
              </Heading>

              <Heading scale="lg" color="text">
                {t("Stake PLANT LP's token to earn new tokens.")}
                <br />
                {t('You can unstake at any time.')}
                <br />
                {t('Rewards are calculated per block.')}
              </Heading>
            </Flex>
            <Flex
              flex="1"
              height="fit-content"
              justifyContent="center"
              alignItems="center"
              mt={['24px', null, '0']}
              // The fields themselves are there instead. The space stays, so nothing moves.
              style={worldOn ? { visibility: 'hidden' } : undefined}
            >
              <img src="/images/farms.svg" alt="Farms" width={600} height={315} loading="lazy" decoding="async" />
            </Flex>
          </Flex>
        </PageHeader>
      </div>
      <Page>
        <ControlContainer>
          <ViewControls>
            <ToggleView
              id="clickFarm"
              viewMode={activeViewMode}
              onToggle={(mode: ViewMode) => setViewMode(mode)}
              showFarm={farmViewAvailable}
            />
            <ToggleWrapper>
              <Toggle checked={stakedOnly} onChange={() => setStakedOnly(!stakedOnly)} scale="sm" />
              <Text> {t('Staked only')}</Text>
            </ToggleWrapper>
            <PoolTabButtons basePath="/farms" hasStakeInFinishedPools={stakedInactiveFarms.length > 0} />
          </ViewControls>
          <FilterContainer>
            <LabelWrapper>
              <Text textTransform="uppercase">{t('Sort by')}</Text>
              <Select
                options={[
                  {
                    label: t('Hot'),
                    value: 'hot',
                  },
                  {
                    label: t('APR'),
                    value: 'apr',
                  },
                  {
                    label: t('Multiplier'),
                    value: 'multiplier',
                  },
                  {
                    label: t('Earned'),
                    value: 'earned',
                  },
                  {
                    label: t('Liquidity'),
                    value: 'liquidity',
                  },
                ]}
                onChange={handleSortOptionChange}
              />
            </LabelWrapper>
            <LabelWrapper style={{ marginLeft: 16 }}>
              <Text textTransform="uppercase">{t('Search')}</Text>
              <SearchInput onChange={handleChangeQuery} placeholder="Search Farms" />
            </LabelWrapper>
            {account && isMasterGardenerOwner && (
              <LabelWrapper>
                <IconButtonWrapper>
                  <IconButton variant="secondary" onClick={onAddFarmModal}>
                    <CogIcon color="primary" width="14px" />
                  </IconButton>
                </IconButtonWrapper>
              </LabelWrapper>
            )}
          </FilterContainer>
        </ControlContainer>
        <LowBnbBalanceNotice mb="24px" />
        {renderContent()}
        <EndPage />
        {account && !userDataLoaded && stakedOnly && (
          <Flex justifyContent="center">
            <Loading />
          </Flex>
        )}
        <div ref={loadMoreRef} />
      </Page>
    </>
  )
}

export default Farms
