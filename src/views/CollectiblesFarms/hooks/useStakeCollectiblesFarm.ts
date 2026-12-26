import { useCallback } from 'react'
import { fetchCollectiblesFarmsUserDataAsync } from 'state/actions'
import collectiblesFarmsLogsApi from 'utils/calls/collectiblesFarmsLogs'
import { COLLECTIBLESFARM_GAS_LIMIT } from 'config'
import { useCollectiblesFarmingPool } from 'hooks/useContract'
import { callWithEstimateGas } from 'utils/calls'
import useActiveWeb3React from '../../../hooks/useActiveWeb3React'

const options = {
  fallbackGasLimit: COLLECTIBLESFARM_GAS_LIMIT,
}
const nftDeposit = async (collectiblesFarmContract, tokenId) => {
  const tx = await callWithEstimateGas(collectiblesFarmContract, 'deposit', [tokenId], options)
  const receipt = await tx.wait()
  return receipt.status
}

const useCollectiblesFarmStake = (cfId) => {
  const { account } = useActiveWeb3React()
  const collectiblesFarmContract = useCollectiblesFarmingPool(cfId)

  const handleStake = useCallback(
    async (tokenId: number) => {
      // Errors (wallet rejection, revert) propagate so the caller can show an error instead of a success toast
      await nftDeposit(collectiblesFarmContract, tokenId)

      collectiblesFarmsLogsApi
        .readCollectiblesFarmsLogByAddress(account)
        .then((userFarmCollectibles) => {
          if (userFarmCollectibles.length === 0) {
            const newUserFarmCollectibles = {
              cfId,
              address: account,
              tokenId,
              isApproved: true,
              isStaked: true,
              stakedDate: new Date(),
            }
            collectiblesFarmsLogsApi.createCollectiblesFarmsLogs(newUserFarmCollectibles)
          }
        })
        .catch(console.error)

      fetchCollectiblesFarmsUserDataAsync(account).catch(console.error)
    },
    [account, collectiblesFarmContract, cfId],
  )

  return { onStake: handleStake }
}

export default useCollectiblesFarmStake
