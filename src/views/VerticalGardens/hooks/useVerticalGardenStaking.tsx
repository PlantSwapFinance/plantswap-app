import { VerticalGardenCategory } from 'config/constants/types'
import { useTranslation } from 'contexts/Localization'
import { StakedTokenAmount, Staking, useStakeModals } from 'components/PoolList/staking'
import { useERC20 } from 'hooks/useContract'
import { VerticalGarden } from 'state/types'
import { useVerticalGardensStore } from 'state/verticalGardens/store'
import { getAddress } from 'utils/addressHelpers'
import { toSafeBigNumber } from 'utils/formatBalance'
import StakeModal from '../components/VerticalGardenCard/Modals/StakeModal'
import { useApproveVerticalGarden } from './useApprove'
import useVerticalGardenPrices from './useVerticalGardenPrices'

/** The wallet's stake in a vertical garden, as the shared stake actions need it. */
const useVerticalGardenStaking = (verticalGarden: VerticalGarden): Staking => {
  const { vgId, stakingToken, isFinished, verticalGardenCategory, verticalGardenContractAddress, userData } =
    verticalGarden
  const { t } = useTranslation()
  const isLoading = !useVerticalGardensStore((state) => state.userDataLoaded)
  const { stakingTokenPrice } = useVerticalGardenPrices(verticalGarden)
  const { symbol } = stakingToken
  const stakedBalance = toSafeBigNumber(userData?.stakedBalance)

  const stakingTokenContract = useERC20(stakingToken.address ? getAddress(stakingToken.address) : '')
  const { handleApprove, requestedApproval } = useApproveVerticalGarden(
    stakingTokenContract,
    getAddress(verticalGardenContractAddress),
    vgId,
    symbol,
  )
  const { onStake, onUnstake } = useStakeModals({
    symbol,
    hasTokens: toSafeBigNumber(userData?.stakingTokenBalance).gt(0),
    stakeModal: <StakeModal verticalGarden={verticalGarden} stakingTokenPrice={stakingTokenPrice} />,
    unstakeModal: <StakeModal verticalGarden={verticalGarden} stakingTokenPrice={stakingTokenPrice} isRemovingStake />,
  })
  // Vertical Gardens that take native BNB have nothing to approve.
  const needsApproval =
    !toSafeBigNumber(userData?.allowance).gt(0) && verticalGardenCategory !== VerticalGardenCategory.BINANCE

  return {
    symbol,
    stakedAmount: <StakedTokenAmount balance={stakedBalance} token={stakingToken} tokenPrice={stakingTokenPrice} />,
    isLoading,
    isStaked: stakedBalance.gt(0),
    isFinished,
    approval: needsApproval
      ? { label: t('Approve %symbol%', { symbol }), isPending: requestedApproval, onApprove: handleApprove }
      : undefined,
    onStake,
    onUnstake,
  }
}

export default useVerticalGardenStaking
