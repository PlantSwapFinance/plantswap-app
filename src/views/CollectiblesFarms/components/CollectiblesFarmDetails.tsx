import React from 'react'
import { Text } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import { AmountRow, PoolLinks } from 'components/PoolList/details'
import UpdateRewardRows from 'components/PoolList/UpdateRewardRows'
import { CollectiblesFarm } from 'state/types'
import { getAddress } from 'utils/addressHelpers'
import { getBalanceNumber } from 'utils/formatBalance'
import useUpdateCollectiblesFarm from '../hooks/useUpdateCollectiblesFarm'

/** In percent. The contract does not publish it to the site. */
const REWARD_CUT = 15

interface CollectiblesFarmDetailsProps {
  collectiblesFarm: CollectiblesFarm
  account: string
}

export const CollectiblesTotalStaked: React.FC<{ collectiblesFarm: CollectiblesFarm; small?: boolean }> = ({
  collectiblesFarm: { totalStaked },
  small,
}) => {
  const { t } = useTranslation()
  return (
    <AmountRow
      small={small}
      label={t('Total collectibles staked')}
      value={getBalanceNumber(totalStaked, 0)}
      unit=" NFT"
      isLoading={totalStaked === undefined}
      tooltip={t('Total amount of %symbol% staked in this collectiblesFarm', { symbol: 'NFT' })}
    />
  )
}

export const CollectiblesFarmLinks: React.FC<CollectiblesFarmDetailsProps & { small?: boolean }> = ({
  collectiblesFarm: { stakingRewardToken, collectiblesFarmingPoolContract },
  account,
  small,
}) => (
  <PoolLinks
    account={account}
    token={stakingRewardToken}
    contractAddress={getAddress(collectiblesFarmingPoolContract)}
    walletTokens={[stakingRewardToken]}
    small={small}
  />
)

/** The rows in the foot of a farm's card. */
const CollectiblesFarmDetails: React.FC<CollectiblesFarmDetailsProps> = ({ collectiblesFarm, account }) => {
  const { t } = useTranslation()
  const { onUpdate } = useUpdateCollectiblesFarm(collectiblesFarm.cfId)
  const {
    description,
    stakingRewardToken,
    stakingExtraRewardToken,
    totalStaked,
    lastRewardBlock,
    totalRewardToShare,
    totalRewardExtraTokenToShare,
    pendingPlantInMasterGardener,
    isExtraReward,
    userData,
  } = collectiblesFarm
  const isLoading = totalStaked === undefined
  const harvested = getBalanceNumber(userData?.rewardsHarvested, stakingRewardToken.decimals)

  return (
    <>
      {description && (
        <Text fontSize="10px" color="textSubtle" mb="2px">
          {t(description)}
        </Text>
      )}
      <CollectiblesTotalStaked collectiblesFarm={collectiblesFarm} small />
      {isExtraReward && (
        <AmountRow
          small
          label={t('Reward cut')}
          value={REWARD_CUT}
          decimals={2}
          unit=" %"
          tooltip={
            <div>
              {t('The reward cut is already factor in the apy and pending reward.')}
              <br />
              <br />
              {t('Usage of the reward cut')}
              <br />
              <br />
              {t('50% is use to buy PLANT token and burn them')}
              <br />
              {t('50% is send to the Development Fund to help ecological non profit')}
            </div>
          }
        />
      )}
      <AmountRow
        small
        label={t('Total reward pending distribution')}
        value={
          getBalanceNumber(totalRewardToShare, stakingRewardToken.decimals) +
          getBalanceNumber(pendingPlantInMasterGardener, stakingRewardToken.decimals)
        }
        decimals={3}
        unit={` ${stakingRewardToken.symbol}`}
        isLoading={isLoading}
      />
      {stakingExtraRewardToken && (
        <AmountRow
          small
          value={getBalanceNumber(totalRewardExtraTokenToShare, stakingExtraRewardToken.decimals)}
          decimals={3}
          unit={` ${stakingExtraRewardToken.symbol}`}
          isLoading={isLoading}
        />
      )}
      {harvested > 0 && (
        <AmountRow
          small
          label={t('You previously harvested')}
          value={harvested}
          decimals={4}
          unit={` ${stakingRewardToken.symbol}`}
        />
      )}
      <UpdateRewardRows
        account={account}
        lastUpdateBlock={lastRewardBlock}
        automaticUpdates={t('Deposit, Withdraw and Harvest trigger automatically the update.')}
        onUpdate={onUpdate}
      />
      <CollectiblesFarmLinks collectiblesFarm={collectiblesFarm} account={account} small />
    </>
  )
}

export default CollectiblesFarmDetails
