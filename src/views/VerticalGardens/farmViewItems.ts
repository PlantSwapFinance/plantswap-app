import BigNumber from 'bignumber.js'
import { ContextApi } from 'contexts/Localization/types'
import { VerticalGarden } from 'state/types'
import { getBalanceNumber } from 'utils/formatBalance'
import { formatAmount, isPositive, toFarmToken } from 'components/FarmView/helpers'
import { getTowerSize } from 'components/FarmView/layout'
import { FarmViewItem } from 'components/FarmView/types'
import { VerticalGardenAprs } from './helpers'

/** The garden pays PLANT on top of its reward token when it has an allocation in the MasterGardener. */
export const earnsPlant = (verticalGarden: VerticalGarden): boolean =>
  (verticalGarden.verticalGardenMasterGardenerAllocPt ?? 0) > 0

export const getTotalStakedUsd = (verticalGarden: VerticalGarden): number =>
  getBalanceNumber(verticalGarden.totalStaked, verticalGarden.stakingToken.decimals) *
  (verticalGarden.stakingTokenPrice ?? 0)

const formatPercent = (value: BigNumber, maximumFractionDigits = 2) =>
  `${formatAmount(value.toNumber(), maximumFractionDigits)}%`

/** Maps a vertical garden, as the page already holds it, to its tower and label in the farm view. */
export const toFarmViewItem = (
  verticalGarden: VerticalGarden,
  { rewardTokenApr, plantTokenApr }: VerticalGardenAprs,
  t: ContextApi['t'],
): FarmViewItem => {
  const {
    vgId,
    stakingToken,
    stakingRewardToken,
    verticalEarningToken,
    isFinished,
    totalStaked,
    depositFee,
    userData,
  } = verticalGarden
  const withPlant = earnsPlant(verticalGarden)

  const rewardTokens = [toFarmToken(stakingRewardToken)]
  if (withPlant) rewardTokens.unshift(toFarmToken(verticalEarningToken))

  const earnSymbols = withPlant
    ? `🌱${verticalEarningToken.symbol} + ${stakingRewardToken.symbol}`
    : stakingRewardToken.symbol
  const stakedBalance = getBalanceNumber(userData?.stakedBalance, stakingToken.decimals)
  const pendingReward = getBalanceNumber(userData?.pendingReward, stakingRewardToken.decimals)
  const pendingPlantReward = getBalanceNumber(userData?.pendingPlantReward, verticalEarningToken.decimals)

  let aprText = t('Finished')
  if (!isFinished) {
    aprText = withPlant
      ? `${t('APR')} ${formatPercent(plantTokenApr)} + ${formatPercent(rewardTokenApr)}`
      : `${t('APR')} ${formatPercent(rewardTokenApr)}`
  }

  const details: FarmViewItem['details'] = []
  if (userData) {
    let earned = `${formatAmount(pendingReward, 4)} ${stakingRewardToken.symbol}`
    if (withPlant) earned = `${formatAmount(pendingPlantReward, 4)} ${verticalEarningToken.symbol} + ${earned}`
    details.push({ label: t('Earned'), value: earned })
  }
  details.push({
    label: t('Total staked'),
    value: `${formatAmount(getBalanceNumber(totalStaked, stakingToken.decimals), 0)} ${stakingToken.symbol}`,
  })
  if (depositFee !== undefined) {
    details.push({ label: t('Deposit fee'), value: `${formatAmount(depositFee / 100)}%` })
  }

  return {
    id: vgId,
    tower: {
      id: vgId,
      stakingTokens: [toFarmToken(stakingToken)],
      rewardTokens,
      isFinished: Boolean(isFinished),
      isStaked: isPositive(userData?.stakedBalance),
      hasPendingReward: isPositive(userData?.pendingReward) || isPositive(userData?.pendingPlantReward),
      size: getTowerSize(getTotalStakedUsd(verticalGarden)),
    },
    title: `${t('Earn')} ${earnSymbols}`,
    subtitle: `${t('Stake')} ${stakingToken.symbol} · ${aprText}`,
    compactText: isFinished
      ? `${stakingToken.symbol} · ${t('Finished')}`
      : `${stakingToken.symbol} · ${formatPercent(plantTokenApr.plus(rewardTokenApr), 1)}`,
    stakeText:
      stakedBalance > 0 ? `${t('Your stake')}: ${formatAmount(stakedBalance, 4)} ${stakingToken.symbol}` : undefined,
    details,
  }
}
