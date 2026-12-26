import React from 'react'
import BigNumber from 'bignumber.js'
import { PoolCategory } from 'config/constants/types'
import { useTranslation } from 'contexts/Localization'
import StakeTokenModal from 'components/PoolList/StakeTokenModal'
import useTheme from 'hooks/useTheme'
import { Pool } from 'state/types'
import { getFullDisplayBalance } from 'utils/formatBalance'
import useStakePool from '../hooks/useStakePool'
import useUnstakePool from '../hooks/useUnstakePool'

interface StakeModalProps {
  pool: Pool
  isRemovingStake?: boolean
  onDismiss?: () => void
}

const StakeModal: React.FC<StakeModalProps> = ({ pool, isRemovingStake = false, onDismiss }) => {
  const {
    sousId,
    stakingToken,
    stakingTokenPrice,
    earningToken,
    stakingLimit,
    poolCategory,
    enableEmergencyWithdraw,
    userData: { stakedBalance, stakingTokenBalance },
  } = pool
  const { t } = useTranslation()
  const { theme } = useTheme()
  const { onStake } = useStakePool(sousId, poolCategory === PoolCategory.BINANCE)
  const { onUnstake } = useUnstakePool(sousId, enableEmergencyWithdraw)
  const hasLimit = stakingLimit.gt(0) && !isRemovingStake
  const limitText = {
    amount: getFullDisplayBalance(stakingLimit, stakingToken.decimals, 0),
    token: stakingToken.symbol,
  }

  const getAmountError = (amount: BigNumber) =>
    hasLimit && amount.plus(stakedBalance).gt(stakingLimit)
      ? t('Maximum total stake: %amount% %token%', limitText)
      : undefined

  const commonProps = {
    headerBackground: theme.colors.gradients.cardHeader,
    token: stakingToken,
    tokenPrice: stakingTokenPrice,
    isRemovingStake,
    onDismiss,
  }

  if (isRemovingStake) {
    return (
      <StakeTokenModal
        {...commonProps}
        title={t('Unstake')}
        max={stakedBalance}
        successMessage={t('Your %symbol% earnings have also been harvested to your wallet!', {
          symbol: earningToken.symbol,
        })}
        onConfirm={onUnstake}
      />
    )
  }

  return (
    <StakeTokenModal
      {...commonProps}
      title={t('Stake in Pool')}
      max={hasLimit ? BigNumber.min(stakingTokenBalance, stakingLimit) : stakingTokenBalance}
      notice={hasLimit ? t('Max stake for this pool: %amount% %token%', limitText) : undefined}
      getAmountError={getAmountError}
      successMessage={t('Your %symbol% funds have been staked in the pool!', { symbol: stakingToken.symbol })}
      onConfirm={onStake}
    />
  )
}

export default StakeModal
