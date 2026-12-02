import BigNumber from 'bignumber.js'
import { Token } from 'config/constants/types'
import { VerticalGarden } from 'state/types'
import { getImageUrlFromToken } from 'components/TokenImage'
import { getBalanceNumber } from 'utils/formatBalance'
import { getTowerSize } from './layout'
import { FarmToken, FarmTower } from './types'

const toFarmToken = (token: Token): FarmToken => {
  const imageUrl = getImageUrlFromToken(token)
  return { key: imageUrl, symbol: token.symbol, imageUrl }
}

const isPositive = (value: BigNumber | string | number | undefined): boolean =>
  value !== undefined && value !== null && new BigNumber(value).gt(0)

/** The garden pays PLANT on top of its reward token when it has an allocation in the MasterGardener. */
export const earnsPlant = (verticalGarden: VerticalGarden): boolean =>
  (verticalGarden.verticalGardenMasterGardenerAllocPt ?? 0) > 0

export const getTotalStakedUsd = (verticalGarden: VerticalGarden): number =>
  getBalanceNumber(verticalGarden.totalStaked, verticalGarden.stakingToken.decimals) *
  (verticalGarden.stakingTokenPrice ?? 0)

/** Maps a garden, as the page already holds it, to what its tower needs. */
export const toFarmTower = (verticalGarden: VerticalGarden): FarmTower => {
  const { vgId, stakingToken, stakingRewardToken, verticalEarningToken, isFinished, userData } = verticalGarden

  const rewardTokens = [toFarmToken(stakingRewardToken)]
  if (earnsPlant(verticalGarden)) {
    rewardTokens.unshift(toFarmToken(verticalEarningToken))
  }

  return {
    id: vgId,
    stakingToken: toFarmToken(stakingToken),
    rewardTokens,
    isFinished: Boolean(isFinished),
    isStaked: isPositive(userData?.stakedBalance),
    hasPendingReward: isPositive(userData?.pendingReward) || isPositive(userData?.pendingPlantReward),
    size: getTowerSize(getTotalStakedUsd(verticalGarden)),
  }
}
