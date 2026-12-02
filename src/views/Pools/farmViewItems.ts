import { ContextApi } from 'contexts/Localization/types'
import { Pool } from 'state/types'
import { formatAmount, isPositive, toAmount, toFarmToken } from 'components/FarmView/helpers'
import { getTowerSize } from 'components/FarmView/layout'
import { FarmViewItem } from 'components/FarmView/types'
import { getAprData } from './helpers'

export const getTotalStakedUsd = (pool: Pool): number =>
  toAmount(pool.totalStaked, pool.stakingToken.decimals) * (pool.stakingTokenPrice ?? 0)

/** The APR the pool's card shows. Zero while it is not known. */
const getPoolApr = (pool: Pool): number => {
  if (pool.isFinished || !pool.apr) return 0
  const { apr } = getAprData(pool, 0)
  return Number.isFinite(apr) ? apr : 0
}

export const getHighestApr = (pools: Pool[]): number =>
  pools.reduce((highest, pool) => Math.max(highest, getPoolApr(pool)), 0)

/** Maps a pool, as the page already holds it, to its tower and label in the farm view. */
export const toFarmViewItem = (pool: Pool, t: ContextApi['t']): FarmViewItem => {
  const { sousId, stakingToken, earningToken, isFinished, totalStaked, userData } = pool
  const apr = getPoolApr(pool)
  const stakedBalance = toAmount(userData?.stakedBalance, stakingToken.decimals)
  const pendingReward = toAmount(userData?.pendingReward, earningToken.decimals)

  let aprText = t('Finished')
  if (!isFinished) aprText = apr > 0 ? `${t('APR')} ${formatAmount(apr)}%` : t('APR')

  const details: FarmViewItem['details'] = []
  if (userData) {
    details.push({ label: t('Earned'), value: `${formatAmount(pendingReward, 4)} ${earningToken.symbol}` })
  }
  details.push({
    label: t('Total staked'),
    value: `${formatAmount(toAmount(totalStaked, stakingToken.decimals), 0)} ${stakingToken.symbol}`,
  })

  let compactText = `${earningToken.symbol} · ${t('Finished')}`
  if (!isFinished) compactText = apr > 0 ? `${earningToken.symbol} · ${formatAmount(apr, 1)}%` : earningToken.symbol

  return {
    id: sousId,
    tower: {
      id: sousId,
      kind: 'pond',
      stakingTokens: [toFarmToken(stakingToken)],
      rewardTokens: [toFarmToken(earningToken)],
      isFinished: Boolean(isFinished),
      isStaked: isPositive(userData?.stakedBalance),
      hasPendingReward: isPositive(userData?.pendingReward),
      size: getTowerSize(getTotalStakedUsd(pool)),
    },
    title: `${t('Earn')} ${earningToken.symbol}`,
    subtitle: `${t('Stake')} ${stakingToken.symbol} · ${aprText}`,
    compactText,
    stakeText:
      stakedBalance > 0 ? `${t('Your stake')}: ${formatAmount(stakedBalance, 4)} ${stakingToken.symbol}` : undefined,
    details,
  }
}
