import { getEarnings } from 'components/PoolList/earnings'
import { VerticalGarden } from 'state/types'
import CollectModal from '../components/VerticalGardenCard/Modals/CollectModal'
import useVerticalGardenPrices from './useVerticalGardenPrices'

/** What the wallet can harvest from a garden. One harvest pays both rewards, so either modal sends the same one. */
const useVerticalGardenEarnings = (verticalGarden: VerticalGarden) => {
  const { vgId, stakingRewardToken, verticalEarningToken, userData, emergencyWithdrawOnly } = verticalGarden
  const { rewardTokenPrice, plantPrice } = useVerticalGardenPrices(verticalGarden)

  const withModal = (token: typeof stakingRewardToken, pending: typeof userData.estimateReward, price: number) => {
    const earnings = getEarnings(pending, token, price)
    return {
      token,
      price,
      earnings,
      // Left out where the contract rejects every harvest.
      harvestModal: emergencyWithdrawOnly ? undefined : (
        <CollectModal
          formattedBalance={earnings.formattedBalance}
          fullBalance={earnings.fullBalance}
          stakingRewardToken={token}
          earningsDollarValue={earnings.dollarValue}
          vgId={vgId}
        />
      ),
    }
  }

  return {
    reward: withModal(stakingRewardToken, userData?.estimateReward, rewardTokenPrice),
    plant: withModal(verticalEarningToken, userData?.estimatePlantReward, plantPrice),
  }
}

export default useVerticalGardenEarnings
