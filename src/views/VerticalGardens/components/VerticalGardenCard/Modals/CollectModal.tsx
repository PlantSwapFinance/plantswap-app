import React from 'react'
import { Token } from 'config/constants/types'
import HarvestModal from 'components/PoolList/HarvestModal'
import useHarvestVerticalGarden from '../../../hooks/useHarvestVerticalGarden'
import useStakeVerticalGarden from '../../../hooks/useStakeVerticalGarden'

interface CollectModalProps {
  formattedBalance: string
  fullBalance: string
  stakingRewardToken: Token
  earningsDollarValue: number
  vgId: number
  isBnbPool?: boolean
  isCompoundPool?: boolean
  onDismiss?: () => void
}

const CollectModal: React.FC<CollectModalProps> = ({
  fullBalance,
  stakingRewardToken,
  vgId,
  isCompoundPool = false,
  formattedBalance,
  earningsDollarValue,
  onDismiss,
}) => {
  const { onReward } = useHarvestVerticalGarden(vgId)
  const { onStake } = useStakeVerticalGarden(vgId)

  return (
    <HarvestModal
      token={stakingRewardToken}
      formattedBalance={formattedBalance}
      fullBalance={fullBalance}
      earningsDollarValue={earningsDollarValue}
      onHarvest={onReward}
      onCompound={isCompoundPool ? () => onStake(fullBalance, stakingRewardToken.decimals) : undefined}
      onDismiss={onDismiss}
    />
  )
}

export default CollectModal
