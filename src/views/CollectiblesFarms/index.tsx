import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import styled from 'styled-components'
import BigNumber from 'bignumber.js'
import { Heading, Flex, Text, EndPage, IconButton, AddIcon, useModal } from '@plantswap/uikit'
import orderBy from 'lodash/orderBy'
import partition from 'lodash/partition'
import { useTranslation } from 'contexts/Localization'
import usePersistState from 'hooks/usePersistState'
import useViewMode from 'hooks/useViewMode'
import { useFetchPubliCollectiblesFarmsData, useCollectiblesFarms } from 'state/collectiblesFarms/hooks'
import { useBlocksPerYear } from 'state/block/hooks'
import { usePollFarmsData, usePricePlantBusd } from 'state/farms/hooks'
import { latinise } from 'utils/latinise'
import FlexLayout from 'components/Layout/Flex'
import Page from 'components/Layout/Page'
import PageHeader from 'components/PageHeader'
import SearchInput from 'components/SearchInput'
import Select, { OptionProps } from 'components/Select/Select'
import { CollectiblesFarm } from 'state/types'
import Loading from 'components/Loading'
import PoolCard from './components/CollectiblesFarmCard'
import PoolTabButtons from './components/CollectiblesFarmTabButtons'
import CollectiblesFarmsTable from './components/CollectiblesFarmsTable/CollectiblesFarmsTable'
import { ViewMode } from 'components/ToggleView'
import FarmView from 'components/FarmView/FarmView'
import useFarmViewAvailable from 'components/FarmView/useFarmViewAvailable'
import { formatAmount, formatUsd, getFarmStats } from 'components/FarmView/helpers'
import { getCollectiblesFarmApr } from './helpers'
import { toFarmViewItem } from './farmViewItems'
import AddCollectiblesFarms from './components/CollectiblesFarmCard/Modals/AddCollectiblesFarms'
import useActiveWeb3React from '../../hooks/useActiveWeb3React'
// import { getAprData, getPlantVaultEarnings } from './helpers'

const CardLayout = styled(FlexLayout)`
  justify-content: center;
`

const PoolControls = styled.div`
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

const LabelWrapper = styled.div`
  > ${Text} {
    font-size: 12px;
  }
`

const ControlStretch = styled(Flex)`
  > div {
    flex: 1;
  }
`

const IconButtonWrapper = styled.div`
  display: flex;
  padding-top: 6px;
  padding-left: 12px;
`

const NUMBER_OF_POOLS_VISIBLE = 12

const Pools: React.FC = () => {
  const location = useLocation()
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()
  const { available: farmViewAvailable, markUnavailable: markFarmViewUnavailable } = useFarmViewAvailable()
  // The view on show is in the URL (?view=card, list or 3d); a 3D choice shows the cards where 3D is not on offer.
  const [activeViewMode, setViewMode] = useViewMode({
    localStorageKey: 'plant_pool_view',
    farmAvailable: farmViewAvailable,
  })
  const plantPrice = usePricePlantBusd()
  const blocksPerYear = useBlocksPerYear()
  const { collectiblesFarms, userDataLoaded } = useCollectiblesFarms(account)
  const [stakedOnly, setStakedOnly] = usePersistState(false, { localStorageKey: 'plant_pool_staked' })
  const [numberOfPoolsVisible, setNumberOfPoolsVisible] = useState(NUMBER_OF_POOLS_VISIBLE)
  const [observerIsSet, setObserverIsSet] = useState(false)
  const loadMoreRef = useRef<HTMLDivElement>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [sortOption, setSortOption] = useState('hot')
  const chosenPoolsLength = useRef(0)

  // TODO aren't arrays in dep array checked just by reference, i.e. it will rerender every time reference changes?
  const [finishedPools, openPools] = useMemo(
    () => partition(collectiblesFarms, (collectiblesFarm) => collectiblesFarm.isFinished),
    [collectiblesFarms],
  )
  const stakedOnlyFinishedPools = useMemo(
    () =>
      finishedPools.filter((collectiblesFarm) => {
        return (
          collectiblesFarm.userData && new BigNumber(collectiblesFarm.userData.collectiblesBalance).isGreaterThan(0)
        )
      }),
    [finishedPools],
  )
  const stakedOnlyOpenPools = useMemo(
    () =>
      openPools.filter((collectiblesFarm) => {
        return (
          collectiblesFarm.userData && new BigNumber(collectiblesFarm.userData.collectiblesBalance).isGreaterThan(0)
        )
      }),
    [openPools],
  )
  const hasStakeInFinishedPools = stakedOnlyFinishedPools.length > 0

  usePollFarmsData()
  useFetchPubliCollectiblesFarmsData()

  useEffect(() => {
    const showMorePools = (entries) => {
      const [entry] = entries
      if (entry.isIntersecting) {
        setNumberOfPoolsVisible((poolsCurrentlyVisible) => {
          if (poolsCurrentlyVisible <= chosenPoolsLength.current) {
            return poolsCurrentlyVisible + NUMBER_OF_POOLS_VISIBLE
          }
          return poolsCurrentlyVisible
        })
      }
    }

    if (!observerIsSet) {
      const loadMoreObserver = new IntersectionObserver(showMorePools, {
        rootMargin: '0px',
        threshold: 1,
      })
      loadMoreObserver.observe(loadMoreRef.current)
      setObserverIsSet(true)
    }
  }, [observerIsSet])

  const showFinishedPools = location.pathname.includes('history')

  const handleChangeSearchQuery = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(event.target.value)
  }

  const handleSortOptionChange = (option: OptionProps): void => {
    setSortOption(option.value)
  }

  const sortPools = (poolsToSort: CollectiblesFarm[]) => {
    switch (sortOption) {
      case 'apr':
        // Ternary is needed to prevent collectiblesFarms without APR (like MIX) getting top spot
        return orderBy(poolsToSort, (collectiblesFarm: CollectiblesFarm) => (collectiblesFarm.apr ? 1 : 0), 'desc')
      case 'earned':
        return orderBy(
          poolsToSort,
          (collectiblesFarm: CollectiblesFarm) => {
            if (!collectiblesFarm.userData || !collectiblesFarm.stakingExtraRewardTokenPrice) {
              return 0
            }
            return collectiblesFarm.userData.pendingReward
              .times(collectiblesFarm.stakingExtraRewardTokenPrice)
              .toNumber()
          },
          'desc',
        )
      case 'totalStaked':
        return orderBy(
          poolsToSort,
          (collectiblesFarm: CollectiblesFarm) => collectiblesFarm.totalStaked.toNumber(),
          'desc',
        )
      default:
        return poolsToSort
    }
  }

  let chosenPools
  if (showFinishedPools) {
    chosenPools = stakedOnly ? stakedOnlyFinishedPools : finishedPools
  } else {
    chosenPools = stakedOnly ? stakedOnlyOpenPools : openPools
  }

  if (searchQuery) {
    const lowercaseQuery = latinise(searchQuery.toLowerCase())
    chosenPools = chosenPools.filter((collectiblesFarm) =>
      latinise(collectiblesFarm.stakingRewardToken.symbol.toLowerCase()).includes(lowercaseQuery),
    )
  }

  chosenPools = sortPools(chosenPools).slice(0, numberOfPoolsVisible)
  chosenPoolsLength.current = chosenPools.length

  const cardLayout = (
    <CardLayout>
      {chosenPools.map((collectiblesFarm) => (
        <PoolCard key={collectiblesFarm.cfId} collectiblesFarm={collectiblesFarm} account={account} />
      ))}
    </CardLayout>
  )

  const tableLayout = (
    <CollectiblesFarmsTable collectiblesFarms={chosenPools} account={account} userDataLoaded={userDataLoaded} />
  )

  let layout = tableLayout
  if (activeViewMode === ViewMode.CARD) {
    layout = cardLayout
  } else if (activeViewMode === ViewMode.FARM) {
    layout = (
      <FarmView
        items={chosenPools.map((collectiblesFarm: CollectiblesFarm) =>
          toFarmViewItem(collectiblesFarm, blocksPerYear, t),
        )}
        stats={getFarmStats(
          [
            { label: t('PLANT price'), value: plantPrice.toNumber(), format: (value) => formatUsd(value, 4) },
            {
              label: t('Highest APR'),
              value: chosenPools.reduce(
                (highest: number, collectiblesFarm: CollectiblesFarm) =>
                  collectiblesFarm.isFinished
                    ? highest
                    : Math.max(highest, getCollectiblesFarmApr(collectiblesFarm, blocksPerYear)),
                0,
              ),
              format: (value) => `${formatAmount(value)}%`,
            },
          ],
          { label: 'PlantSwap', value: t('Collectibles Farms') },
        )}
        renderPanel={(id) => {
          const collectiblesFarm = chosenPools.find((candidate: CollectiblesFarm) => candidate.cfId === id)
          return collectiblesFarm ? <PoolCard collectiblesFarm={collectiblesFarm} account={account} /> : null
        }}
        onUnavailable={markFarmViewUnavailable}
      />
    )
  }

  const [onAddFarmByAdminModal] = useModal(<AddCollectiblesFarms account={account} />)

  return (
    <>
      <PageHeader wide="half">
        <Flex justifyContent="space-between" flexDirection={['column', null, null, 'row']}>
          <Flex flex="1" flexDirection="column" mr={['8px', 0]}>
            <Heading as="h1" scale="xxl" color="secondary" mb="24px">
              {t('Collectibles Farms')}
            </Heading>
            <Heading scale="md" color="text">
              {t('Stake your Plantswap Collectibles to earn PLANT.')}
              <br />
              {t('Earn collectibles by farming with collectibles or PLANT token.')}
              <br />
              {t('Rewards are calculated per block, some of it go')}
              <br />
              {t('toward buying PLANT token on the market and burning them')}
              <br />
              {t('and the remaining go toward the PlantSwap Development Fund')}
            </Heading>
          </Flex>
          <Flex flex="1" height="fit-content" justifyContent="center" alignItems="center" mt={['24px', null, '0']}>
            <img
              src="/images/collectibles.svg"
              alt="Gardens"
              width={600}
              height={315}
              loading="lazy"
              decoding="async"
            />
          </Flex>
        </Flex>
      </PageHeader>

      <Page>
        <PoolControls>
          <PoolTabButtons
            stakedOnly={stakedOnly}
            setStakedOnly={setStakedOnly}
            hasStakeInFinishedPools={hasStakeInFinishedPools}
            viewMode={activeViewMode}
            showFarmView={farmViewAvailable}
            setViewMode={setViewMode}
          />
          <FilterContainer>
            <LabelWrapper>
              <Text fontSize="12px" bold color="textSubtle" textTransform="uppercase">
                {t('Sort by')}
              </Text>
              <ControlStretch>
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
                      label: t('Earned'),
                      value: 'earned',
                    },
                    {
                      label: t('Total staked'),
                      value: 'totalStaked',
                    },
                    {
                      label: t('Collectibles Earn'),
                      value: 'nftIdentifier',
                    },
                  ]}
                  onChange={handleSortOptionChange}
                />
              </ControlStretch>
            </LabelWrapper>
            <LabelWrapper style={{ marginLeft: 16 }}>
              <Text fontSize="12px" bold color="textSubtle" textTransform="uppercase">
                {t('Search')}
              </Text>
              <SearchInput onChange={handleChangeSearchQuery} placeholder="Search Collectibles Farms" />
            </LabelWrapper>
            <LabelWrapper>
              <IconButtonWrapper>
                <IconButton variant="secondary" onClick={onAddFarmByAdminModal}>
                  <AddIcon color="primary" width="14px" />
                </IconButton>
              </IconButtonWrapper>
            </LabelWrapper>
          </FilterContainer>
        </PoolControls>
        {showFinishedPools && (
          <Text fontSize="20px" color="failure" pb="32px">
            {t('These collectiblesFarms are no longer distributing rewards. Please unstake your tokens.')}
          </Text>
        )}
        {account && !userDataLoaded && stakedOnly && (
          <Flex justifyContent="center" mb="4px">
            <Loading />
          </Flex>
        )}
        {layout}
        <div ref={loadMoreRef} />
        <EndPage />
      </Page>
    </>
  )
}

export default Pools
