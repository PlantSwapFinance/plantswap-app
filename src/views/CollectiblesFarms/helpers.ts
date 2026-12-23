import BigNumber from 'bignumber.js'
import { CollectiblesFarm } from 'state/types'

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
