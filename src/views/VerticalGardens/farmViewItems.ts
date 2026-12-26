import BigNumber from 'bignumber.js'
import { ContextApi } from 'contexts/Localization/types'
import { VerticalGarden } from 'state/types'
import { formatAmount, isPositive, toAmount, toFarmToken } from 'components/FarmView/helpers'
import { getTowerSize } from 'components/FarmView/layout'
import { FarmViewItem } from 'components/FarmView/types'
import { VerticalGardenAprs, earnsPlant, getTitles, getTokenPrices } from './helpers'

export const getTotalStakedUsd = (verticalGarden: VerticalGarden, cakePrice: BigNumber): number =>
  toAmount(verticalGarden.totalStaked, verticalGarden.stakingToken.decimals) *
  getTokenPrices(verticalGarden, cakePrice).stakingTokenPrice

const formatPercent = (value: BigNumber, maximumFractionDigits = 2) =>
  `${formatAmount(value.toNumber(), maximumFractionDigits)}%`

/** Maps a vertical garden, as the page already holds it, to its tower and label in the farm view. */
export const toFarmViewItem = (
  verticalGarden: VerticalGarden,
  { rewardTokenApr, plantTokenApr }: VerticalGardenAprs,
  cakePrice: BigNumber,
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
  const { title, subtitle } = getTitles(verticalGarden, t)

  const rewardTokens = [toFarmToken(stakingRewardToken)]
  if (withPlant) rewardTokens.unshift(toFarmToken(verticalEarningToken))

  const stakedBalance = toAmount(userData?.stakedBalance, stakingToken.decimals)
  const pendingReward = toAmount(userData?.estimateReward, stakingRewardToken.decimals)
  const pendingPlantReward = toAmount(userData?.estimatePlantReward, verticalEarningToken.decimals)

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
    value: `${formatAmount(toAmount(totalStaked, stakingToken.decimals), 0)} ${stakingToken.symbol}`,
  })
  if (depositFee !== undefined) {
    details.push({ label: t('Deposit fee'), value: `${formatAmount(depositFee / 100)}%` })
  }

  return {
    id: vgId,
    tower: {
      id: vgId,
      kind: 'tower',
      stakingTokens: [toFarmToken(stakingToken)],
      rewardTokens,
      isFinished: Boolean(isFinished),
      isStaked: isPositive(userData?.stakedBalance),
      hasPendingReward: isPositive(userData?.estimateReward) || isPositive(userData?.estimatePlantReward),
      size: getTowerSize(getTotalStakedUsd(verticalGarden, cakePrice)),
    },
    title,
    subtitle: `${subtitle} · ${aprText}`,
    compactText: isFinished
      ? `${stakingToken.symbol} · ${t('Finished')}`
      : `${stakingToken.symbol} · ${formatPercent(plantTokenApr.plus(rewardTokenApr), 1)}`,
    stakeText:
      stakedBalance > 0 ? `${t('Your stake')}: ${formatAmount(stakedBalance, 4)} ${stakingToken.symbol}` : undefined,
    details,
  }
}
