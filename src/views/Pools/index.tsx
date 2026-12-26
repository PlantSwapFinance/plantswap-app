import React from 'react'
import { useTranslation } from 'contexts/Localization'
import { formatAmount, formatUsd, getFarmStats, toAmount } from 'components/FarmView/helpers'
import LowBnbBalanceNotice from 'components/LowBnbBalanceNotice'
import PoolListPage, { PoolListHeader } from 'components/PoolList/PoolListPage'
import { PoolListAccessors } from 'components/PoolList/selectPools'
import usePoolList from 'components/PoolList/usePoolList'
import { usePollFarmsData, usePricePlantBusd } from 'state/farms/hooks'
import { useFetchPublicPoolsData, usePools } from 'state/pools/hooks'
import { Pool } from 'state/types'
import useActiveWeb3React from '../../hooks/useActiveWeb3React'
import HelpButton from './components/HelpButton'
import PoolCard from './components/PoolCard'
import PoolRow from './components/PoolRow'
import { getHighestApr, getTotalStakedUsd, toFarmViewItem } from './farmViewItems'
import { getPoolEarnings } from './helpers'

const accessors: PoolListAccessors<Pool> = {
  isStaked: ({ userData }) => userData.stakedBalance.gt(0),
  getSearchText: ({ earningToken, stakingToken }) => `${earningToken.symbol} ${stakingToken.symbol}`,
  sortValues: {
    apr: ({ apr }) => apr,
    earned: (pool) => getPoolEarnings(pool).dollarValue,
    totalStaked: ({ totalStaked, stakingToken }) => toAmount(totalStaked, stakingToken.decimals),
  },
}

const Pools: React.FC = () => {
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()
  const { pools, userDataLoaded } = usePools(account)
  const plantPrice = usePricePlantBusd()
  const list = usePoolList(pools, accessors)

  usePollFarmsData()
  useFetchPublicPoolsData()

  return (
    <PoolListPage
      header={
        <PoolListHeader
          title={t('Finished pools')}
          description={[
            t('These pools ended in May 2021 and no longer pay rewards.'),
            t('Withdraw your tokens here, and stake PLANT in the Gardens instead.'),
          ]}
        >
          <HelpButton />
        </PoolListHeader>
      }
      list={list}
      getId={({ sousId }) => sousId}
      renderCard={(pool) => <PoolCard pool={pool} account={account} />}
      renderRow={(pool) => <PoolRow pool={pool} account={account} userDataLoaded={userDataLoaded} />}
      getFarmView={(visiblePools) => ({
        items: visiblePools.map((pool) => toFarmViewItem(pool, t)),
        stats: getFarmStats(
          [
            { label: t('PLANT price'), value: plantPrice.toNumber(), format: (value) => formatUsd(value, 4) },
            {
              label: t('Total value staked'),
              value: visiblePools.reduce((sum, pool) => sum + getTotalStakedUsd(pool), 0),
              format: (value) => formatUsd(value),
            },
            {
              label: t('Highest APR'),
              value: getHighestApr(visiblePools),
              format: (value) => `${formatAmount(value)}%`,
            },
          ],
          { label: 'PlantSwap', value: t('Syrup Pools') },
        ),
      })}
      isLoadingStakes={Boolean(account) && !userDataLoaded}
      searchPlaceholder="Search Pools"
      finishedNotice={t('These pools are no longer distributing rewards. Please unstake your tokens.')}
      notice={<LowBnbBalanceNotice mb="24px" />}
    />
  )
}

export default Pools
