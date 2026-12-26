import { Interface } from 'ethers'
import collectiblesFarmingPoolABI from 'config/abi/collectiblesFarmingPool.json'
import { parsePublicData, PUBLIC_DATA_METHODS } from 'state/collectiblesFarms/fetchCollectiblesFarms'

const NFT_ADDRESS = '0x24CAa6b3F0ca1E1c7f6bdD0AAcCD0b2f3CC30C61'

const ANSWERS = {
  collectiblesStaked: 7n,
  nftAddress: NFT_ADDRESS.toLowerCase(),
  totalTokenPerBlock: 250000000000000000n,
  variantIdStart: 0,
  variantIdEnd: 4,
  isActive: true,
  isAddedByUser: false,
  lastRewardBlock: 12345678n,
  depositBlockTimeMinimum: 28800n,
  depositPointsPerToken: 5,
}

describe('collectibles farms public data', () => {
  const contract = new Interface(collectiblesFarmingPoolABI)
  // Encoded and decoded like the multicall does, so every value is an ethers Result
  const results = PUBLIC_DATA_METHODS.map((name) =>
    contract.decodeFunctionResult(name, contract.encodeFunctionResult(name, [ANSWERS[name]])),
  )
  const data = parsePublicData(results)

  it('keeps the amounts as serialized numbers', () => {
    expect(data).toMatchObject({
      totalStaked: '7',
      totalTokenPerBlock: '250000000000000000',
      depositBlockTimeMinimum: '28800',
      depositPointsPerToken: '5',
    })
  })

  it('reads the flags as booleans', () => {
    expect(data.isActive).toBe(true)
    expect(data.isAddedByUser).toBe(false)
  })

  it('reads the collection and its variants', () => {
    expect(data.nftAddress.toLowerCase()).toBe(NFT_ADDRESS.toLowerCase())
    expect(data).toMatchObject({ variantIdStart: 0, variantIdEnd: 4 })
  })

  it('reads the block of the last reward', () => {
    expect(data.lastRewardBlock).toBe('12345678')
  })
})
