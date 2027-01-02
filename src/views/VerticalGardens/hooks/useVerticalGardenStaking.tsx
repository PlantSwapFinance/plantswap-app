import { VerticalGardenCategory } from 'config/constants/types'
import { useTranslation } from 'contexts/Localization'
import { StakedTokenAmount, Staking, useStakeModals } from 'components/PoolList/staking'
import { useERC20 } from 'hooks/useContract'
import { VerticalGarden } from 'state/types'
import { useVerticalGardensStore } from 'state/verticalGardens/store'
import { getAddress } from 'utils/addressHelpers'
import { toSafeBigNumber } from 'utils/formatBalance'
import { getMissingApproval, getWithdrawable } from '../helpers'
import StakeModal from '../components/VerticalGardenCard/Modals/StakeModal'
import { useApproveVerticalGarden } from './useApprove'
import useVerticalGardenPrices from './useVerticalGardenPrices'

/** The wallet's stake in a vertical garden, as the shared stake actions need it. */
const useVerticalGardenStaking = (verticalGarden: VerticalGarden): Staking => {
  const {
    vgId,
    stakingToken,
    verticalEarningToken,
    isFinished,
    verticalGardenCategory,
    verticalGardenContractAddress,
    userData,
  } = verticalGarden
  const { t } = useTranslation()
  const isLoading = !useVerticalGardensStore((state) => state.userDataLoaded)
  const { stakingTokenPrice } = useVerticalGardenPrices(verticalGarden)
  const { symbol } = stakingToken
  const stakedBalance = toSafeBigNumber(userData?.stakedBalance)

  // Vertical Gardens that take native BNB have nothing to approve.
  const missingApproval =
    verticalGardenCategory === VerticalGardenCategory.BINANCE ? undefined : getMissingApproval(verticalGarden)
  const approvedToken = missingApproval === 'plant' ? verticalEarningToken : stakingToken
  const approvedTokenContract = useERC20(approvedToken.address ? getAddress(approvedToken.address) : '')
  const { handleApprove, requestedApproval } = useApproveVerticalGarden(
    approvedTokenContract,
    getAddress(verticalGardenContractAddress),
    vgId,
    approvedToken.symbol,
    missingApproval === 'plant',
    isFinished
      ? t('You can now unstake from the %symbol% vertical Garden!', { symbol })
      : t('You can now stake in the %symbol% vertical Garden!', { symbol }),
  )
  const { onStake, onUnstake } = useStakeModals({
    symbol,
    hasTokens: toSafeBigNumber(userData?.stakingTokenBalance).gt(0),
    stakeModal: <StakeModal verticalGarden={verticalGarden} stakingTokenPrice={stakingTokenPrice} />,
    unstakeModal: <StakeModal verticalGarden={verticalGarden} stakingTokenPrice={stakingTokenPrice} isRemovingStake />,
  })

  return {
    symbol,
    stakedAmount: <StakedTokenAmount balance={stakedBalance} token={stakingToken} tokenPrice={stakingTokenPrice} />,
    isLoading,
    isStaked: stakedBalance.gt(0),
    isFinished,
    approval: missingApproval
      ? {
          label: t('Approve %symbol%', { symbol: approvedToken.symbol }),
          isPending: requestedApproval,
          onApprove: handleApprove,
        }
      : undefined,
    isUnstakeOnHold: getWithdrawable(verticalGarden) === undefined,
    onStake,
    onUnstake,
  }
}

export default useVerticalGardenStaking
