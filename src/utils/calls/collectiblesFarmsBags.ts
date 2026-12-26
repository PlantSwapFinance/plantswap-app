import { functionTable } from './netlifyFunctions'

/** What a wallet did with an NFT in a collectibles farm. The bags and the logs store the same columns. */
export interface CollectiblesFarmActivity {
  cfId: number | string
  address: string
  tokenId?: number | string
  variationId?: number | string
  isApproving?: boolean
  isApproved?: boolean
  isStaked?: boolean
  approveDate?: Date
  stakedDate?: Date
  unstakedDate?: Date
}

const bags = functionTable<CollectiblesFarmActivity>('collectiblesFarmsBags')

export default {
  createCollectiblesFarmsBags: bags.create,
  readAllCollectiblesFarmsBags: bags.readAll,
  readCollectiblesFarmsBag: bags.read,
  readCollectiblesFarmsBagByCfId: (cfId: number | string) => bags.readBy('cfid', cfId),
  readCollectiblesFarmsBagByTokenId: (tokenId: number | string) => bags.readBy('tokenId', tokenId),
  readCollectiblesFarmsBagByAddress: (address: string) => bags.readBy('address', address),
  updateCollectiblesFarmsBags: bags.update,
  deleteCollectiblesFarmsBags: bags.remove,
}
