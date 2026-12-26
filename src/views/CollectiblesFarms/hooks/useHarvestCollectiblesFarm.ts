import { useCallback } from 'react'
import { refreshCollectiblesFarmsUserData } from 'state/collectiblesFarms'
import { fetchUserStakedTokenIds } from 'state/collectiblesFarms/fetchCollectiblesFarmsUser'
import { useCollectiblesFarmingPool } from 'hooks/useContract'
import { COLLECTIBLESFARM_GAS_LIMIT } from 'config'
import { callWithEstimateGas } from 'utils/calls'
import useActiveWeb3React from '../../../hooks/useActiveWeb3React'

const options = {
  fallbackGasLimit: COLLECTIBLESFARM_GAS_LIMIT,
}

/** The farm pays rewards per staked token, so each one takes its own transaction. */
const harvestCollectiblesFarm = async (collectiblesFarmContract, account: string) => {
  const tokenIds = await fetchUserStakedTokenIds(account, await collectiblesFarmContract.getAddress())
  if (tokenIds.length === 0) {
    throw new Error('No staked collectible to harvest')
  }

  for (const tokenId of tokenIds) {
    const tx = await callWithEstimateGas(collectiblesFarmContract, 'harvestReward', [tokenId], options)
    await tx.wait()
  }
}

const useCollectiblesFarmHarvest = (cfId) => {
  const { account } = useActiveWeb3React()
  const collectiblesFarmContract = useCollectiblesFarmingPool(cfId)

  const handleHarvest = useCallback(async () => {
    await harvestCollectiblesFarm(collectiblesFarmContract, account)
    refreshCollectiblesFarmsUserData(account).catch(console.error)
  }, [account, collectiblesFarmContract])

  return { onReward: handleHarvest }
}

export default useCollectiblesFarmHarvest
