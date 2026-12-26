import React from 'react'
import { useTranslation } from 'contexts/Localization'
import CategoryTag from 'components/PoolList/CategoryTag'
import PoolCard from 'components/PoolList/PoolCard'
import { CardStake } from 'components/PoolList/staking'
import { AprRow } from 'components/PoolList/TokenApr'
import { VerticalGarden } from 'state/types'
import { earnsPlant, getTitles, isStaked } from '../../helpers'
import useVerticalGardenStaking from '../../hooks/useVerticalGardenStaking'
import { PlantApr, RewardApr } from '../GardenApr'
import GardenDetails from '../GardenDetails'
import GardenHarvest from '../GardenHarvest'
import GardenImage from '../GardenImage'

interface VerticalGardenProps {
  verticalGarden: VerticalGarden
}

const CardActions: React.FC<VerticalGardenProps> = ({ verticalGarden }) => {
  const staking = useVerticalGardenStaking(verticalGarden)
  return (
    <>
      {verticalGarden.harvest && <GardenHarvest verticalGarden={verticalGarden} />}
      <CardStake staking={staking} />
    </>
  )
}

const CardAprs: React.FC<VerticalGardenProps> = ({ verticalGarden }) => {
  const { t } = useTranslation()
  const { stakingRewardToken, verticalEarningToken } = verticalGarden
  const tooltip = t('This pool’s rewards aren’t compounded automatically, so we show APR')

  return (
    <>
      {earnsPlant(verticalGarden) && (
        <AprRow label={`${verticalEarningToken.symbol} ${t('APR')}`} tooltip={tooltip}>
          <PlantApr verticalGarden={verticalGarden} bold />
        </AprRow>
      )}
      <AprRow label={`${stakingRewardToken.symbol} ${t('APR')}`} tooltip={tooltip}>
        <RewardApr verticalGarden={verticalGarden} bold />
      </AprRow>
    </>
  )
}

const VerticalGardenCard: React.FC<VerticalGardenProps & { account: string }> = ({ verticalGarden, account }) => {
  const { t } = useTranslation()

  return (
    <PoolCard
      account={account}
      isFinished={verticalGarden.isFinished}
      {...getTitles(verticalGarden, t)}
      image={<GardenImage verticalGarden={verticalGarden} size={64} />}
      headerBackground={isStaked(verticalGarden) ? 'newTrees' : 'bubblegum'}
      apr={<CardAprs verticalGarden={verticalGarden} />}
      actions={<CardActions verticalGarden={verticalGarden} />}
      tag={<CategoryTag category={verticalGarden.verticalGardenCategory} />}
      details={<GardenDetails verticalGarden={verticalGarden} account={account} />}
    />
  )
}

export default VerticalGardenCard
