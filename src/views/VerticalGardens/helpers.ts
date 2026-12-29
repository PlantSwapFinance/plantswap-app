import BigNumber from 'bignumber.js'
import { Token } from 'config/constants/types'
import { ContextApi } from 'contexts/Localization/types'
import { VerticalGarden } from 'state/types'
import { SECONDS_PER_YEAR } from 'utils/blockTime'
import { toSafeBigNumber } from 'utils/formatBalance'

/** The garden pays PLANT on top of its reward token when it has an allocation in the MasterGardener. */
export const earnsPlant = (verticalGarden: VerticalGarden): boolean =>
  (verticalGarden.verticalGardenMasterGardenerAllocPt ?? 0) > 0

export const isStaked = (verticalGarden: VerticalGarden): boolean =>
  toSafeBigNumber(verticalGarden.userData?.stakedBalance).gt(0)

/**
 * The most the wallet can withdraw now. An emergency withdrawal is paid from the garden's stake
 * in the other protocol's pool, and reverts when that holds less.
 */
export const getWithdrawable = ({ userData, emergencyWithdrawOnly, pooledStake }: VerticalGarden): BigNumber => {
  const staked = toSafeBigNumber(userData?.stakedBalance)
  if (!emergencyWithdrawOnly || pooledStake === undefined) return staked
  return BigNumber.min(staked, toSafeBigNumber(pooledStake))
}

/** What the garden pays, and what it takes. */
export const getTitles = (verticalGarden: VerticalGarden, t: ContextApi['t']): { title: string; subtitle: string } => {
  const { stakingToken, stakingRewardToken, verticalEarningToken } = verticalGarden
  const earned = earnsPlant(verticalGarden)
    ? `🌱${verticalEarningToken.symbol} + ${stakingRewardToken.symbol}`
    : stakingRewardToken.symbol
  return { title: `${t('Earn')} ${earned}`, subtitle: t('Stake %symbol%', { symbol: stakingToken.symbol }) }
}

/**
 * Prices in USD, zero while unknown. CAKE has a live price; the other tokens
 * only have the one the garden's configuration was written with, if any.
 */
export const getTokenPrices = (
  { stakingToken, stakingTokenPrice, stakingRewardToken, stakingRewardTokenPrice }: VerticalGarden,
  cakePrice: BigNumber,
): { stakingTokenPrice: number; rewardTokenPrice: number } => {
  const getPrice = (token: Token, configured: number | undefined) =>
    token.symbol === 'CAKE' ? cakePrice.toNumber() : (configured ?? 0)
  return {
    stakingTokenPrice: getPrice(stakingToken, stakingTokenPrice),
    rewardTokenPrice: getPrice(stakingRewardToken, stakingRewardTokenPrice),
  }
}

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
    stakingRewardToken,
    lastRewardUpdateBlock,
    lastRewardUpdateBlockPrevious,
    lastRewardUpdateTotalStakedToken,
    lastRewardUpdateRewardTokenGained,
    lastRewardUpdateSeconds,
    plantPerBlock,
    totalStaked,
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
    getTokenPrices(verticalGarden, cakePrice).stakingTokenPrice,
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
