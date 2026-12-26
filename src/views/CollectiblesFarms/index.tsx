import React from 'react'
import { AddIcon, IconButton, useModal } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import { formatAmount, formatUsd, getFarmStats } from 'components/FarmView/helpers'
import PoolListPage, { PoolListHeader } from 'components/PoolList/PoolListPage'
import usePoolList from 'components/PoolList/usePoolList'
import { useBlocksPerYear } from 'state/block/hooks'
import { useCollectiblesFarms, useFetchPubliCollectiblesFarmsData } from 'state/collectiblesFarms/hooks'
import { usePollFarmsData, usePricePlantBusd } from 'state/farms/hooks'
import { CollectiblesFarm } from 'state/types'
import { toSafeBigNumber } from 'utils/formatBalance'
import useActiveWeb3React from '../../hooks/useActiveWeb3React'
import CollectiblesFarmCard from './components/CollectiblesFarmCard'
import AddCollectiblesFarms from './components/CollectiblesFarmCard/Modals/AddCollectiblesFarms'
import CollectiblesFarmRow from './components/CollectiblesFarmsTable/CollectiblesFarmRow'
import { toFarmViewItem } from './farmViewItems'
import { getCollectiblesFarmApr, getPendingReward, getStakedCount } from './helpers'

const CollectiblesFarms: React.FC = () => {
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()
  const { collectiblesFarms, userDataLoaded } = useCollectiblesFarms(account)
  const plantPrice = usePricePlantBusd()
  const blocksPerYear = useBlocksPerYear()
  const [onAddFarm] = useModal(<AddCollectiblesFarms account={account} />)

  usePollFarmsData()
  useFetchPubliCollectiblesFarmsData()

  const getLiveApr = (farm: CollectiblesFarm) => (farm.isFinished ? 0 : getCollectiblesFarmApr(farm, blocksPerYear))

  // Every farm pays PLANT.
  const pricedFarms = collectiblesFarms.map((farm) => ({
    ...farm,
    stakingExtraRewardTokenPrice: plantPrice.toNumber(),
  }))

  const list = usePoolList(pricedFarms, {
    isStaked: (farm) => getStakedCount(farm) > 0,
    getSearchText: ({ label, stakingRewardToken }) => `${label} ${stakingRewardToken.symbol}`,
    sortValues: {
      apr: getLiveApr,
      earned: (farm) => getPendingReward(farm).toNumber(),
      totalStaked: ({ totalStaked }) => toSafeBigNumber(totalStaked).toNumber(),
    },
  })

  return (
    <PoolListPage
      header={
        <PoolListHeader
          wide="half"
          title={t('Collectibles Farms')}
          description={[
            t('Stake your Plantswap Collectibles to earn PLANT.'),
            t('Earn collectibles by farming with collectibles or PLANT token.'),
            t('Rewards are calculated per block, some of it go'),
            t('toward buying PLANT token on the market and burning them'),
            t('and the remaining go toward the PlantSwap Development Fund'),
          ]}
        >
          <img src="/images/collectibles.svg" alt="Gardens" width={600} height={315} loading="lazy" decoding="async" />
        </PoolListHeader>
      }
      list={list}
      getId={({ cfId }) => cfId}
      renderCard={(farm) => <CollectiblesFarmCard collectiblesFarm={farm} account={account} />}
      renderRow={(farm) => (
        <CollectiblesFarmRow collectiblesFarm={farm} account={account} userDataLoaded={userDataLoaded} />
      )}
      getFarmView={(farms) => ({
        items: farms.map((farm) => toFarmViewItem(farm, blocksPerYear, t)),
        stats: getFarmStats(
          [
            { label: t('PLANT price'), value: plantPrice.toNumber(), format: (value) => formatUsd(value, 4) },
            {
              label: t('Highest APR'),
              value: Math.max(0, ...farms.map(getLiveApr)),
              format: (value) => `${formatAmount(value)}%`,
            },
          ],
          { label: 'PlantSwap', value: t('Collectibles Farms') },
        ),
      })}
      isLoadingStakes={Boolean(account) && !userDataLoaded}
      searchPlaceholder="Search Collectibles Farms"
      finishedNotice={t('These collectiblesFarms are no longer distributing rewards. Please unstake your tokens.')}
      extraSortOptions={[{ label: t('Collectibles Earn'), value: 'nftIdentifier' }]}
      action={
        <IconButton variant="secondary" onClick={onAddFarm} aria-label={t('Create a new Collectibles Farm')}>
          <AddIcon color="primary" width="14px" />
        </IconButton>
      }
    />
  )
}

export default CollectiblesFarms
