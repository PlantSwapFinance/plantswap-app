import BigNumber from 'bignumber.js'
import { ContextApi } from 'contexts/Localization/types'
import { CollectiblesFarm } from 'state/types'
import { formatAmount, isPositive, toFarmToken } from 'components/FarmView/helpers'
import { getTowerSize } from 'components/FarmView/layout'
import { FarmViewItem } from 'components/FarmView/types'
import { getCollectiblesFarmApr } from './helpers'

/**
 * Maps a collectibles farm, as the page already holds it, to its tower and
 * label in the farm view. What is staked is NFTs, which have no coin, so the
 * tower only shows the reward token.
 */
export const toFarmViewItem = (
  collectiblesFarm: CollectiblesFarm,
  blocksPerYear: number,
  t: ContextApi['t'],
): FarmViewItem => {
  const { cfId, label, stakingRewardToken, isFinished, lastNftStakedCount, userData } = collectiblesFarm
  const apr = getCollectiblesFarmApr(collectiblesFarm, blocksPerYear)
  const aprText = isFinished ? t('Finished') : `${t('APR')} ${formatAmount(apr)}%`
  const stakedCount = userData?.collectiblesBalance ? new BigNumber(userData.collectiblesBalance).toNumber() : 0

  const details: FarmViewItem['details'] = []
  if (lastNftStakedCount) {
    details.push({
      label: t('Total staked'),
      value: `${formatAmount(new BigNumber(lastNftStakedCount).toNumber(), 0)} NFT`,
    })
  }

  return {
    id: cfId,
    tower: {
      id: cfId,
      kind: 'showcase',
      stakingTokens: [],
      rewardTokens: [toFarmToken(stakingRewardToken)],
      isFinished: Boolean(isFinished),
      isStaked: isPositive(userData?.collectiblesBalance),
      hasPendingReward: false,
      size: getTowerSize(0),
    },
    title: label,
    subtitle: `${t('Earn')} ${stakingRewardToken.symbol} · ${aprText}`,
    compactText: isFinished ? `${label} · ${t('Finished')}` : `${label} · ${formatAmount(apr, 1)}%`,
    stakeText: stakedCount > 0 ? `${t('Your stake')}: ${formatAmount(stakedCount, 0)} NFT` : undefined,
    details,
  }
}
