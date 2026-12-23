import BigNumber from 'bignumber.js'
import { VerticalGarden } from 'state/types'
import { SECONDS_PER_YEAR } from 'utils/blockTime'

export interface VerticalGardenAprs {
  /** APR paid in the staking reward token, in percent. */
  rewardTokenApr: BigNumber
  /** APR paid in the vertical earning token (PLANT), in percent. */
  plantTokenApr: BigNumber
}

/**
 * APRs of a vertical garden. Shared by the garden card and the farm view so both
 * show the same numbers.
 *
 * PLANT is minted per block, so its APR uses what the garden is allocated per
 * block now, its current stake and the chain's current block time.
 * The reward token comes from another protocol, which pays it over time whatever
 * the block time is. Its APR uses the reward gained between the garden's last two
 * updates and the time that really passed between them, which can be years old
 * and from when blocks were slower.
 */
export const getVerticalGardenAprs = (
  verticalGarden: VerticalGarden,
  plantPrice: BigNumber,
  cakePrice: BigNumber,
  blocksPerYear: number,
): VerticalGardenAprs => {
  const {
    stakingToken,
    stakingRewardToken,
    lastRewardUpdateBlock,
    lastRewardUpdateBlockPrevious,
    lastRewardUpdateTotalStakedToken,
    lastRewardUpdateRewardTokenGained,
    lastRewardUpdateSeconds,
    plantPerBlock,
    totalStaked,
    stakingTokenPrice,
  } = verticalGarden

  const blockCount = new BigNumber(lastRewardUpdateBlock ?? 0).minus(lastRewardUpdateBlockPrevious ?? 0)
  const rewardGained = new BigNumber(lastRewardUpdateRewardTokenGained ?? 0)
  const lastUpdateStake = new BigNumber(lastRewardUpdateTotalStakedToken ?? 0)

  let rewardTokenApr = new BigNumber(0)
  let plantTokenApr = new BigNumber(0)

  if (blockCount.gt(0) && lastUpdateStake.gt(0)) {
    const rewardPerStakedTokenPerYear =
      lastRewardUpdateSeconds > 0
        ? rewardGained.div(lastRewardUpdateSeconds).multipliedBy(SECONDS_PER_YEAR).div(lastUpdateStake)
        : new BigNumber(0)

    rewardTokenApr = rewardPerStakedTokenPerYear.multipliedBy(100)
    if (stakingRewardToken.symbol === 'ODDZ') {
      rewardTokenApr = rewardPerStakedTokenPerYear.div(cakePrice.div(0.1)).multipliedBy(100)
    }
    if (stakingRewardToken.symbol === 'CHESS') {
      rewardTokenApr = rewardPerStakedTokenPerYear.div(cakePrice.div(0.2)).multipliedBy(100)
    }
  }

  const stakedValue = new BigNumber(totalStaked ?? 0).multipliedBy(
    stakingToken.symbol === 'CAKE' ? cakePrice : new BigNumber(stakingTokenPrice ?? 0),
  )
  if (stakedValue.gt(0)) {
    plantTokenApr = new BigNumber(plantPerBlock ?? 0)
      .multipliedBy(blocksPerYear)
      .multipliedBy(plantPrice)
      .div(stakedValue)
      .multipliedBy(100)
  }

  return { rewardTokenApr, plantTokenApr }
}
