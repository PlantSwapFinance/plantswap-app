import BigNumber from 'bignumber.js'
import { VerticalGarden } from 'state/types'

const BLOCKS_PER_YEAR = 10512000

export interface VerticalGardenAprs {
  /** APR paid in the staking reward token, in percent. */
  rewardTokenApr: BigNumber
  /** APR paid in the vertical earning token (PLANT), in percent. */
  plantTokenApr: BigNumber
}

/**
 * APRs of a vertical garden, from the rewards gained between its last two
 * updates. Shared by the garden card and the farm view so both show the same
 * numbers.
 */
export const getVerticalGardenAprs = (
  verticalGarden: VerticalGarden,
  plantPrice: BigNumber,
  cakePrice: BigNumber,
): VerticalGardenAprs => {
  const {
    stakingToken,
    stakingRewardToken,
    lastRewardUpdateBlock,
    lastRewardUpdateBlockPrevious,
    lastRewardUpdateTotalStakedToken,
    lastRewardUpdateRewardTokenGained,
    lastRewardUpdatePlantGained,
    stakingTokenPrice,
  } = verticalGarden

  const stakingTokenPriceBigNum = new BigNumber(stakingTokenPrice ?? 0)
  const blockCount = new BigNumber(lastRewardUpdateBlock ?? 0).minus(lastRewardUpdateBlockPrevious ?? 0)
  const rewardGained = new BigNumber(lastRewardUpdateRewardTokenGained ?? 0)
  const plantGained = new BigNumber(lastRewardUpdatePlantGained ?? 0)
  const totalStaked = new BigNumber(lastRewardUpdateTotalStakedToken ?? 0)

  let rewardTokenApr = new BigNumber(0)
  let plantTokenApr = new BigNumber(0)

  if (blockCount.gt(0) && totalStaked.gt(0)) {
    const rewardPerStakedTokenPerYear = rewardGained.div(blockCount).multipliedBy(BLOCKS_PER_YEAR).div(totalStaked)
    const plantPerStakedTokenPerYear = plantGained.div(blockCount).multipliedBy(BLOCKS_PER_YEAR).div(totalStaked)

    rewardTokenApr = rewardPerStakedTokenPerYear.multipliedBy(100)
    if (stakingRewardToken.symbol === 'ODDZ') {
      rewardTokenApr = rewardPerStakedTokenPerYear.div(cakePrice.div(0.1)).multipliedBy(100)
    }
    if (stakingRewardToken.symbol === 'CHESS') {
      rewardTokenApr = rewardPerStakedTokenPerYear.div(cakePrice.div(0.2)).multipliedBy(100)
    }

    if (stakingToken.symbol === 'CAKE') {
      plantTokenApr = plantPerStakedTokenPerYear.div(cakePrice.div(plantPrice)).multipliedBy(100)
    } else if (stakingTokenPriceBigNum.gt(0)) {
      plantTokenApr = plantPerStakedTokenPerYear.div(stakingTokenPriceBigNum.div(plantPrice)).multipliedBy(100)
    }
  }

  return { rewardTokenApr, plantTokenApr }
}
