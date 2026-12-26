import pools from 'config/constants/pools'
import { PoolConfig } from 'config/constants/types'
import { getSouschefContract } from 'utils/contractHelpers'
import { describeNetwork } from '../helpers/network'

describe('Config pools', () => {
  it.each(pools.map((pool) => pool.sousId))('Pool #%d has an unique sousId', (sousId) => {
    const duplicates = pools.filter((p) => sousId === p.sousId)
    expect(duplicates).toHaveLength(1)
  })
  it.each(pools.map((pool) => [pool.sousId, pool.contractAddress]))(
    'Pool #%d has an unique contract address',
    (sousId, contractAddress) => {
      const duplicates = pools.filter((p) => contractAddress[56] === p.contractAddress[56])
      expect(duplicates).toHaveLength(1)
    },
  )
})

describeNetwork('Config pools on chain', () => {
  it.each(pools.map((pool): [number, PoolConfig] => [pool.sousId, pool]))(
    'Pool #%d has the correct staking token',
    async (sousId, pool) => {
      const contract = getSouschefContract(sousId)
      // The contract names the token it takes `tree`.
      const stakedToken: string = await contract.tree()
      expect(stakedToken.toLowerCase()).toBe(pool.stakingToken.address[56].toLowerCase())
    },
  )
})
