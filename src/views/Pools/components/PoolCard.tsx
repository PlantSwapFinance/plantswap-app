import React from 'react'
import { PoolCategory } from 'config/constants/types'
import { useTranslation } from 'contexts/Localization'
import HarvestActionsBase from 'components/HarvestActionsBase'
import SharedPoolCard from 'components/PoolList/PoolCard'
import { ActionTitle, CardStake } from 'components/PoolList/staking'
import { AprRow } from 'components/PoolList/TokenApr'
import { TokenPairImage } from 'components/TokenImage'
import { Pool } from 'state/types'
import { getPoolEarnings, getPoolTitles } from '../helpers'
import usePoolStaking from '../hooks/usePoolStaking'
import CollectModal from './CollectModal'
import PoolApr from './PoolApr'
import PoolDetails, { PoolTypeTag } from './PoolDetails'

interface PoolProps {
  pool: Pool
}

const CardActions: React.FC<PoolProps> = ({ pool }) => {
  const { t } = useTranslation()
  const { sousId, earningToken, earningTokenPrice, harvest, poolCategory } = pool
  const staking = usePoolStaking(pool)

  return (
    <>
      {harvest && (
        <>
          <ActionTitle highlighted={earningToken.symbol}>{t('Earned')}</ActionTitle>
          <HarvestActionsBase
            earnings={getPoolEarnings(pool).raw}
            rewardToken={earningToken}
            rewardTokenPrice={earningTokenPrice}
            isBnbPool={poolCategory === PoolCategory.BINANCE}
            isCompoundPool={sousId === 0}
            isLoading={staking.isLoading}
            collectModalNode={<CollectModal pool={pool} />}
          />
        </>
      )}
      <CardStake staking={staking} />
    </>
  )
}

const PoolCardApr: React.FC<PoolProps> = ({ pool }) => {
  const { t } = useTranslation()
  return (
    <AprRow
      label={pool.isAutoVault ? t('APY') : t('APR')}
      tooltip={
        pool.isAutoVault
          ? t('APY includes compounding, APR doesn’t. This pool’s PLANT is compounded automatically, so we show APY.')
          : t('This pool’s rewards aren’t compounded automatically, so we show APR')
      }
    >
      <PoolApr pool={pool} bold />
    </AprRow>
  )
}

const PoolCard: React.FC<PoolProps & { account: string }> = ({ pool, account }) => {
  const { t } = useTranslation()
  const { stakingToken, earningToken, isFinished, userData } = pool

  return (
    <SharedPoolCard
      account={account}
      isFinished={isFinished}
      {...getPoolTitles(pool, t)}
      image={<TokenPairImage primaryToken={earningToken} secondaryToken={stakingToken} width={64} height={64} />}
      headerBackground={userData.stakedBalance.gt(0) ? 'bubblegum' : 'cardHeader'}
      apr={<PoolCardApr pool={pool} />}
      actions={<CardActions pool={pool} />}
      tag={<PoolTypeTag pool={pool} />}
      details={<PoolDetails pool={pool} account={account} small />}
    />
  )
}

export default PoolCard
