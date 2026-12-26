import { PoolCategory } from 'config/constants/types'
import { useTranslation } from 'contexts/Localization'
import { StakedTokenAmount, Staking, useStakeModals } from 'components/PoolList/staking'
import { useERC20 } from 'hooks/useContract'
import { usePoolsStore } from 'state/pools/store'
import { Pool } from 'state/types'
import { getAddress } from 'utils/addressHelpers'
import StakeModal from '../components/StakeModal'
import { useApprovePool } from './useApprove'

/** The wallet's stake in a pool, as the shared stake actions need it. */
const usePoolStaking = (pool: Pool): Staking => {
  const { sousId, stakingToken, earningToken, stakingTokenPrice, stakingLimit, isFinished, poolCategory } = pool
  const { allowance, stakedBalance, stakingTokenBalance } = pool.userData
  const { t } = useTranslation()
  // `usePools` fills in zeros while the wallet's data is loading, which would ask it to approve again.
  const isLoading = !usePoolsStore((state) => state.userDataLoaded)
  const { symbol } = stakingToken

  const stakingTokenContract = useERC20(stakingToken.address ? getAddress(stakingToken.address) : '')
  const { handleApprove, requestedApproval } = useApprovePool(stakingTokenContract, sousId, earningToken.symbol)
  const { onStake, onUnstake } = useStakeModals({
    symbol,
    hasTokens: stakingTokenBalance.gt(0),
    stakeModal: <StakeModal pool={pool} />,
    unstakeModal: <StakeModal pool={pool} isRemovingStake />,
  })
  // Pools that take native BNB have nothing to approve.
  const needsApproval = !allowance.gt(0) && poolCategory !== PoolCategory.BINANCE

  return {
    symbol,
    stakedAmount: <StakedTokenAmount balance={stakedBalance} token={stakingToken} tokenPrice={stakingTokenPrice} />,
    isLoading,
    isStaked: stakedBalance.gt(0),
    isFinished,
    isLimitReached: stakingLimit.gt(0) && stakedBalance.gte(stakingLimit),
    approval: needsApproval
      ? { label: t('Enable'), isPending: requestedApproval, onApprove: handleApprove }
      : undefined,
    onStake,
    onUnstake,
  }
}

export default usePoolStaking
