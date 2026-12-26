import collectiblesFarmsConfig from 'config/constants/collectiblesFarms'
import collectiblesFarmingPoolABI from 'config/abi/collectiblesFarmingPool.json'
import multicall from 'utils/multicall'
import { getAddress } from 'utils/addressHelpers'
import { toSerializedBigNumber } from 'utils/bigNumber'

/**
 * What to read from each collectibles farm: the store field, and how its value is stored.
 * Multicall answers with one ethers `Result` per call, so the readers get the unwrapped value.
 */
const PUBLIC_FIELDS = {
  totalStaked: { name: 'collectiblesStaked', read: toSerializedBigNumber },
  nftAddress: { name: 'nftAddress', read: String },
  totalTokenPerBlock: { name: 'totalTokenPerBlock', read: toSerializedBigNumber },
  variantIdStart: { name: 'variantIdStart', read: Number },
  variantIdEnd: { name: 'variantIdEnd', read: Number },
  isActive: { name: 'isActive', read: Boolean },
  isAddedByUser: { name: 'isAddedByUser', read: Boolean },
  lastRewardBlock: { name: 'lastRewardBlock', read: toSerializedBigNumber },
  depositBlockTimeMinimum: { name: 'depositBlockTimeMinimum', read: toSerializedBigNumber },
  depositPointsPerToken: { name: 'depositPointsPerToken', read: toSerializedBigNumber },
}

type PublicField = keyof typeof PUBLIC_FIELDS

export type CollectiblesFarmPublicData = {
  [Field in PublicField]: ReturnType<(typeof PUBLIC_FIELDS)[Field]['read']>
}

const fields = Object.keys(PUBLIC_FIELDS) as PublicField[]

/** The contract methods to call, in the order `parsePublicData` reads the answers. */
export const PUBLIC_DATA_METHODS = fields.map((field) => PUBLIC_FIELDS[field].name)

/** Turns the answers of one farm into the values kept in the store. */
export const parsePublicData = (results: ArrayLike<unknown>[]): CollectiblesFarmPublicData =>
  Object.fromEntries(
    fields.map((field, index) => [field, PUBLIC_FIELDS[field].read(results[index][0])]),
  ) as CollectiblesFarmPublicData

/** The public data of every collectibles farm. */
export const fetchCollectiblesFarmTotalStaked = async () => {
  const calls = collectiblesFarmsConfig.flatMap(({ collectiblesFarmingPoolContract }) =>
    PUBLIC_DATA_METHODS.map((name) => ({ address: getAddress(collectiblesFarmingPoolContract), name })),
  )
  const results = await multicall<ArrayLike<unknown>[]>(collectiblesFarmingPoolABI, calls)

  return collectiblesFarmsConfig.map(({ cfId }, index) => {
    const start = index * PUBLIC_DATA_METHODS.length
    return { cfId, ...parsePublicData(results.slice(start, start + PUBLIC_DATA_METHODS.length)) }
  })
}
