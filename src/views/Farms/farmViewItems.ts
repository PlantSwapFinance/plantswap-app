import BigNumber from 'bignumber.js'
import tokens from 'config/constants/tokens'
import { ContextApi } from 'contexts/Localization/types'
import { formatAmount, formatUsd, getFarmStats, isPositive, toAmount, toFarmToken } from 'components/FarmView/helpers'
import { getTowerSize } from 'components/FarmView/layout'
import { FarmStat, FarmViewItem } from 'components/FarmView/types'
import { FarmWithStakedValue } from './components/FarmCard/FarmCard'

/** "PLANT-BNB LP" -> "PLANT-BNB". Same label as the farm's card and table row. */
export const getLpLabel = (farm: FarmWithStakedValue): string =>
  farm.lpSymbol ? farm.lpSymbol.split(' ')[0].toUpperCase() : ''

/**
 * Maps a farm or a garden (a single-token farm), as the Farms and Gardens
 * pages already hold it, to its tower and label in the farm view.
 *
 * `displayApr` is the string the card shows, so both always agree.
 */
export const toFarmViewItem = (
  farm: FarmWithStakedValue,
  displayApr: string | null,
  isActive: boolean,
  t: ContextApi['t'],
): FarmViewItem => {
  const { pid, token, quoteToken, isTokenOnly, multiplier, liquidity, userData } = farm
  const label = getLpLabel(farm)
  const liquidityUsd = liquidity ? new BigNumber(liquidity).toNumber() : 0
  const stakedBalance = toAmount(userData?.stakedBalance)
  const earnings = toAmount(userData?.earnings)

  let subtitle = t('Finished')
  let compactText = `${label} · ${t('Finished')}`
  if (isActive) {
    subtitle = [displayApr ? `${t('APR')} ${displayApr}%` : null, multiplier].filter(Boolean).join(' · ')
    compactText = displayApr ? `${label} · ${displayApr}%` : label
  }

  const details: FarmViewItem['details'] = []
  if (userData) {
    details.push({ label: t('Earned'), value: `${formatAmount(earnings, 4)} ${tokens.plant.symbol}` })
  }
  if (liquidityUsd > 0) {
    details.push({ label: t('Liquidity'), value: formatUsd(liquidityUsd) })
  }
  if (multiplier) {
    details.push({ label: t('Multiplier'), value: multiplier })
  }

  return {
    id: pid,
    tower: {
      id: pid,
      // A farm is a crop field, a garden (one token) a raised bed with a tree.
      kind: isTokenOnly ? 'bed' : 'field',
      // A liquidity pair shows both of its tokens around the tower.
      stakingTokens: isTokenOnly ? [toFarmToken(token)] : [toFarmToken(token), toFarmToken(quoteToken)],
      rewardTokens: [toFarmToken(tokens.plant)],
      isFinished: !isActive,
      isStaked: isPositive(userData?.stakedBalance),
      hasPendingReward: isPositive(userData?.earnings),
      size: getTowerSize(liquidityUsd),
    },
    title: label,
    subtitle,
    compactText,
    stakeText:
      stakedBalance > 0
        ? `${t('Your stake')}: ${formatAmount(stakedBalance, 4)} ${isTokenOnly ? label : 'LP'}`
        : undefined,
    details,
  }
}

/** The billboard lines of the Farms and Gardens pages. */
export const getFarmViewStats = (
  farms: FarmWithStakedValue[],
  plantPrice: BigNumber,
  isActive: boolean,
  fallbackValue: string,
  t: ContextApi['t'],
): FarmStat[] => {
  const totalLiquidity = farms.reduce(
    (sum, farm) => sum + (farm.liquidity ? new BigNumber(farm.liquidity).toNumber() : 0),
    0,
  )
  const highestApr = isActive
    ? farms.reduce((highest, farm) => Math.max(highest, (farm.apr ?? 0) + (farm.lpRewardsApr ?? 0)), 0)
    : 0

  return getFarmStats(
    [
      { label: t('PLANT price'), value: plantPrice.toNumber(), format: (value) => formatUsd(value, 4) },
      { label: t('Liquidity'), value: totalLiquidity, format: (value) => formatUsd(value) },
      { label: t('Highest APR'), value: highestApr, format: (value) => `${formatAmount(value)}%` },
    ],
    { label: 'PlantSwap', value: fallbackValue },
  )
}
