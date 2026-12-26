import React from 'react'
import { useTranslation } from 'contexts/Localization'
import StakeTokenModal from 'components/PoolList/StakeTokenModal'
import useTheme from 'hooks/useTheme'
import { VerticalGarden } from 'state/types'
import { toSafeBigNumber } from 'utils/formatBalance'
import useStakeVerticalGarden from '../../../hooks/useStakeVerticalGarden'
import useUnstakeVerticalGarden from '../../../hooks/useUnstakeVerticalGarden'

interface StakeModalProps {
  verticalGarden: VerticalGarden
  stakingTokenPrice: number
  isRemovingStake?: boolean
  onDismiss?: () => void
}

const StakeModal: React.FC<StakeModalProps> = ({
  verticalGarden,
  stakingTokenPrice,
  isRemovingStake = false,
  onDismiss,
}) => {
  const { vgId, stakingToken, stakingRewardToken, userData, depositFee } = verticalGarden
  const { t } = useTranslation()
  const { theme } = useTheme()
  const { onStake } = useStakeVerticalGarden(vgId)
  const { onUnstake } = useUnstakeVerticalGarden(vgId)

  return (
    <StakeTokenModal
      title={isRemovingStake ? t('Unstake') : t('Stake in Vertical Garden')}
      headerBackground={theme.colors.gradients.newTrees}
      token={stakingToken}
      tokenPrice={stakingTokenPrice}
      max={toSafeBigNumber(isRemovingStake ? userData.stakedBalance : userData.stakingTokenBalance)}
      isRemovingStake={isRemovingStake}
      notice={
        depositFee > 0 && !isRemovingStake
          ? t('This Garden has a %fee%% deposit fee!', { fee: depositFee / 100 })
          : undefined
      }
      successMessage={
        isRemovingStake
          ? t('Your %symbol% earnings have also been harvested to your wallet!', { symbol: stakingRewardToken.symbol })
          : t('Your %symbol% funds have been staked in the vertical Garden!', { symbol: stakingToken.symbol })
      }
      onConfirm={isRemovingStake ? onUnstake : onStake}
      onDismiss={onDismiss}
    />
  )
}

export default StakeModal
