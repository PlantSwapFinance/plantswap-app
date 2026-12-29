import React from 'react'
import { CogIcon, IconButton, Text, useModal } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import { formatAmount, formatUsd, getFarmStats, toAmount } from 'components/FarmView/helpers'
import { getEarnings } from 'components/PoolList/earnings'
import PoolListPage, { PoolListHeader } from 'components/PoolList/PoolListPage'
import usePoolList from 'components/PoolList/usePoolList'
import { useBlocksPerYear } from 'state/block/hooks'
import { usePollFarmsData, usePriceCakeBusd, usePricePlantBusd } from 'state/farms/hooks'
import { VerticalGarden } from 'state/types'
import { useFetchPubliVerticalGardensData, useVerticalGardens } from 'state/verticalGardens/hooks'
import useActiveWeb3React from '../../hooks/useActiveWeb3React'
import useMasterGardenerOwner from '../../hooks/useMasterGardenerOwner'
import ManageVerticalGardensModal from './components/ManageVerticalGardensModal'
import VerticalGardenCard from './components/VerticalGardenCard'
import VerticalGardenRow from './components/VerticalGardenRow'
import { getTotalStakedUsd, toFarmViewItem } from './farmViewItems'
import { getTokenPrices, getVerticalGardenAprs, isStaked } from './helpers'

const VerticalGardens: React.FC = () => {
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()
  const { verticalGardens, userDataLoaded } = useVerticalGardens(account)
  const plantPrice = usePricePlantBusd()
  const cakePrice = usePriceCakeBusd()
  const blocksPerYear = useBlocksPerYear()
  const { isOwner: isMasterGardenerOwner } = useMasterGardenerOwner()
  const [onManageVerticalGardens] = useModal(<ManageVerticalGardensModal />)

  usePollFarmsData()
  useFetchPubliVerticalGardensData()

  const getAprs = (garden: VerticalGarden) => getVerticalGardenAprs(garden, plantPrice, cakePrice, blocksPerYear)
  const getTotalApr = (garden: VerticalGarden) => {
    const { rewardTokenApr, plantTokenApr } = getAprs(garden)
    return garden.isFinished ? 0 : rewardTokenApr.plus(plantTokenApr).toNumber()
  }

  const list = usePoolList(verticalGardens, {
    isStaked,
    getSearchText: ({ stakingToken, stakingRewardToken, verticalEarningToken }) =>
      `${stakingToken.symbol} ${stakingRewardToken.symbol} ${verticalEarningToken.symbol}`,
    sortValues: {
      apr: getTotalApr,
      earned: (garden) =>
        getEarnings(
          garden.userData?.estimateReward,
          garden.stakingRewardToken,
          getTokenPrices(garden, cakePrice).rewardTokenPrice,
        ).dollarValue +
        getEarnings(garden.userData?.estimatePlantReward, garden.verticalEarningToken, plantPrice).dollarValue,
      totalStaked: ({ totalStaked, stakingToken }) => toAmount(totalStaked, stakingToken.decimals),
    },
  })

  return (
    <PoolListPage
      header={
        <PoolListHeader
          wide="half"
          title={t('Vertical Gardens')}
          description={[
            t('Stake PLANT, LPs or other token and earn PLANT and other Token.'),
            t('You can unstake at any time.'),
            t('Rewards are calculated per block, some of it go'),
            t('toward buying PLANT token on the market and burning them'),
            t('and the remaining go toward the PlantSwap Development Fund'),
          ]}
        >
          <img
            src="/images/verticalGardens.svg"
            alt={t('Gardens')}
            width={600}
            height={315}
            loading="lazy"
            decoding="async"
          />
        </PoolListHeader>
      }
      list={list}
      getId={({ vgId }) => vgId}
      renderCard={(garden) => <VerticalGardenCard verticalGarden={garden} account={account} />}
      renderRow={(garden) => (
        <VerticalGardenRow verticalGarden={garden} account={account} userDataLoaded={userDataLoaded} />
      )}
      getFarmView={(gardens) => ({
        items: gardens.map((garden) => toFarmViewItem(garden, getAprs(garden), cakePrice, t)),
        stats: getFarmStats(
          [
            { label: t('PLANT price'), value: plantPrice.toNumber(), format: (value) => formatUsd(value, 4) },
            {
              label: t('Total value staked'),
              value: gardens.reduce((sum, garden) => sum + getTotalStakedUsd(garden, cakePrice), 0),
              format: (value) => formatUsd(value),
            },
            {
              label: t('Highest APR'),
              value: Math.max(0, ...gardens.map(getTotalApr)),
              format: (value) => `${formatAmount(value)}%`,
            },
          ],
          { label: 'PlantSwap', value: t('Vertical Gardens') },
        ),
      })}
      isLoadingStakes={Boolean(account) && !userDataLoaded}
      searchPlaceholder="Search Vertical Gardens"
      finishedNotice={t('These verticalGardens are no longer distributing rewards. Please unstake your tokens.')}
      notice={
        !list.showFinished &&
        verticalGardens.every(({ isFinished }) => isFinished) && (
          <Text mb="32px">{t('No vertical garden is open. To withdraw a stake, open the Finished tab.')}</Text>
        )
      }
      action={
        account && isMasterGardenerOwner ? (
          <IconButton variant="secondary" onClick={onManageVerticalGardens} aria-label={t('Manage Vertical Gardens')}>
            <CogIcon color="primary" width="14px" />
          </IconButton>
        ) : undefined
      }
    />
  )
}

export default VerticalGardens
