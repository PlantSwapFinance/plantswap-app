import BigNumber from 'bignumber.js'
import uniqBy from 'lodash/uniqBy'
import { ContextApi } from 'contexts/Localization/types'
import { CollectiblesFarm } from 'state/types'
import { toSafeBigNumber } from 'utils/formatBalance'

/**
 * The PLANT APR of a collectibles farm, in percent: its share of the
 * MasterGardener allocation over a year, split between the NFTs staked in it.
 */
export const getCollectiblesFarmApr = (collectiblesFarm: CollectiblesFarm, blocksPerYear: number): number => {
  const { collectiblesFarmMasterGardenerAllocPt, lastNftStakedCount } = collectiblesFarm
  const stakedCount = lastNftStakedCount ? new BigNumber(lastNftStakedCount) : null
  const apr = new BigNumber(collectiblesFarmMasterGardenerAllocPt ?? 0)
    .dividedBy(2000)
    .multipliedBy(blocksPerYear)
    .dividedBy(stakedCount && stakedCount.gt(1) ? stakedCount : 1)
    .dividedBy(100)
    .toNumber()

  return Number.isFinite(apr) ? apr : 0
}

export const getStakedCount = (collectiblesFarm: CollectiblesFarm): number =>
  toSafeBigNumber(collectiblesFarm.userData?.collectiblesBalance).toNumber()

/** The PLANT the wallet can harvest, in the token's smallest unit. */
export const getPendingReward = (collectiblesFarm: Pick<CollectiblesFarm, 'userData'>): BigNumber =>
  toSafeBigNumber(collectiblesFarm.userData?.pendingReward)

/** What the farm pays, and which collectibles it takes. */
export const getTitles = (
  { label, stakingRewardToken, collectiblesFarmMasterGardenerAllocPt }: CollectiblesFarm,
  t: ContextApi['t'],
): { title: string; subtitle: string } => ({
  title: `${t('Earn')} ${collectiblesFarmMasterGardenerAllocPt > 0 ? '🌱' : ''}${stakingRewardToken.symbol}`,
  subtitle: t('Stake %symbol% collectibles', { symbol: label }),
})

/** A farm without a range of variants takes them all. */
export const acceptsVariant = (
  { variantIdStart, variantIdEnd }: Pick<CollectiblesFarm, 'variantIdStart' | 'variantIdEnd'>,
  variationId: number,
): boolean => !(variantIdEnd >= 1) || (variationId >= variantIdStart && variationId <= variantIdEnd)

export interface StakedNft {
  tokenId: number
  variationId: number
}

/**
 * The collectibles a wallet has in a farm, from the records the site keeps of
 * them. A collectible is recorded once when it is approved and again when it is
 * staked, so each one is only taken once.
 */
export const getStakedNfts = (
  records: { data: Record<'cfId' | 'tokenId' | 'variationId', string | number> }[],
  cfId: number,
): StakedNft[] => {
  const staked = records
    .filter(({ data }) => Number(data.cfId) === cfId)
    .map(({ data }) => ({ tokenId: Number(data.tokenId), variationId: Number(data.variationId) }))
  return uniqBy(staked, 'tokenId')
}
