import React from 'react'
import { CollectiblesFarmCategory } from 'config/constants/types'
import { useTranslation } from 'contexts/Localization'
import CategoryTag from 'components/PoolList/CategoryTag'
import PoolCard from 'components/PoolList/PoolCard'
import { ActionTitle, CardStake } from 'components/PoolList/staking'
import { AprRow } from 'components/PoolList/TokenApr'
import { CollectiblesFarm } from 'state/types'
import { BIG_ZERO } from 'utils/bigNumber'
import { getStakedCount, getTitles } from '../../helpers'
import useCollectiblesFarmStaking from '../../hooks/useCollectiblesFarmStaking'
import CollectiblesFarmApr from '../CollectiblesFarmApr'
import CollectiblesFarmDetails from '../CollectiblesFarmDetails'
import CollectiblesFarmImage from '../CollectiblesFarmImage'
import HarvestActions from './CardActions/HarvestActions'

interface CollectiblesFarmProps {
  collectiblesFarm: CollectiblesFarm
}

const CardActions: React.FC<CollectiblesFarmProps> = ({ collectiblesFarm }) => {
  const { t } = useTranslation()
  const { cfId, harvest, stakingRewardToken, stakingExtraRewardTokenPrice, collectiblesFarmCategory } = collectiblesFarm
  const staking = useCollectiblesFarmStaking(collectiblesFarm)

  return (
    <>
      {harvest && (
        <>
          <ActionTitle highlighted={stakingRewardToken.symbol}>{t('Earned')}</ActionTitle>
          <HarvestActions
            // The pending reward is not read from the contract yet.
            earnings={BIG_ZERO}
            stakingRewardToken={stakingRewardToken}
            cfId={cfId}
            stakingExtraRewardTokenPrice={stakingExtraRewardTokenPrice}
            isBnbPool={collectiblesFarmCategory === CollectiblesFarmCategory.BINANCE}
            isLoading={staking.isLoading}
          />
        </>
      )}
      <CardStake staking={staking} />
    </>
  )
}

const CollectiblesFarmCard: React.FC<CollectiblesFarmProps & { account: string }> = ({ collectiblesFarm, account }) => {
  const { t } = useTranslation()
  const { description, stakingRewardToken, isFinished, collectiblesFarmCategory } = collectiblesFarm

  return (
    <PoolCard
      account={account}
      isFinished={isFinished}
      {...getTitles(collectiblesFarm, t)}
      description={t(description)}
      image={<CollectiblesFarmImage collectiblesFarm={collectiblesFarm} />}
      headerBackground={getStakedCount(collectiblesFarm) > 0 ? 'newTrees' : 'bubblegum'}
      apr={
        <AprRow label={`${stakingRewardToken.symbol} ${t('APR')}`}>
          <CollectiblesFarmApr collectiblesFarm={collectiblesFarm} bold />
        </AprRow>
      }
      actions={<CardActions collectiblesFarm={collectiblesFarm} />}
      tag={<CategoryTag category={collectiblesFarmCategory} />}
      details={<CollectiblesFarmDetails collectiblesFarm={collectiblesFarm} account={account} />}
    />
  )
}

export default CollectiblesFarmCard
