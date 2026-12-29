import React from 'react'
import { useTranslation } from 'contexts/Localization'
import StakeTokenModal from 'components/PoolList/StakeTokenModal'
import useTheme from 'hooks/useTheme'
import { VerticalGarden } from 'state/types'
import { BIG_ZERO } from 'utils/bigNumber'
import { getFullDisplayBalance, toSafeBigNumber } from 'utils/formatBalance'
import { getWithdrawable } from '../../../helpers'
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
  const { vgId, stakingToken, stakingRewardToken, userData, depositFee, emergencyWithdrawOnly } = verticalGarden
  const { t } = useTranslation()
  const { theme } = useTheme()
  const { onStake } = useStakeVerticalGarden(vgId)
  const { onUnstake } = useUnstakeVerticalGarden(vgId)
  const { symbol } = stakingToken
  // The modal opens once this is known.
  const withdrawable = getWithdrawable(verticalGarden) ?? BIG_ZERO

  const getNotice = () => {
    if (!isRemovingStake) {
      return depositFee > 0 ? t('This Garden has a %fee%% deposit fee!', { fee: depositFee / 100 }) : undefined
    }
    if (!emergencyWithdrawOnly) return undefined
    const forfeit = t(
      'Normal withdrawals and harvests no longer work in this garden. Unstaking returns your %symbol% and gives up the pending rewards.',
      { symbol },
    )
    if (withdrawable.gte(toSafeBigNumber(userData?.stakedBalance))) return forfeit
    const limit = t('The garden can only pay back %amount% %symbol% right now. The rest of your stake stays in it.', {
      amount: getFullDisplayBalance(withdrawable, stakingToken.decimals, 4),
      symbol,
    })
    return `${forfeit} ${limit}`
  }

  const getSuccessMessage = () => {
    if (!isRemovingStake) return t('Your %symbol% funds have been staked in the vertical Garden!', { symbol })
    return emergencyWithdrawOnly
      ? t('Your %symbol% is back in your wallet!', { symbol })
      : t('Your %symbol% earnings have also been harvested to your wallet!', { symbol: stakingRewardToken.symbol })
  }

  return (
    <StakeTokenModal
      title={isRemovingStake ? t('Unstake') : t('Stake in Vertical Garden')}
      headerBackground={theme.colors.gradients.newTrees}
      token={stakingToken}
      tokenPrice={stakingTokenPrice}
      max={isRemovingStake ? withdrawable : toSafeBigNumber(userData.stakingTokenBalance)}
      isRemovingStake={isRemovingStake}
      notice={getNotice()}
      successMessage={getSuccessMessage()}
      onConfirm={isRemovingStake ? onUnstake : onStake}
      onDismiss={onDismiss}
    />
  )
}

export default StakeModal
