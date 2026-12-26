import { useCallback } from 'react'
import { fetchCollectiblesFarmsUserDataAsync } from 'state/actions'
import { useCollectiblesFarmingPool } from 'hooks/useContract'
import { VERTICALGARDEN_GAS_LIMIT } from 'config'
import useActiveWeb3React from '../../../hooks/useActiveWeb3React'

const options = {
  gasLimit: VERTICALGARDEN_GAS_LIMIT,
}

const updateCollectiblesFarm = async (collectiblesFarmContract) => {
  const tx = await collectiblesFarmContract.updateReward(options)
  const receipt = await tx.wait()
  return receipt.status
}

const useUpdateCollectiblesFarm = (cfId) => {
  const { account } = useActiveWeb3React()
  const collectiblesFarmContract = useCollectiblesFarmingPool(cfId)

  const handleUpdate = useCallback(async () => {
    await updateCollectiblesFarm(collectiblesFarmContract)
    fetchCollectiblesFarmsUserDataAsync(account).catch(console.error)
  }, [account, collectiblesFarmContract])

  return { onUpdate: handleUpdate }
}

export default useUpdateCollectiblesFarm
