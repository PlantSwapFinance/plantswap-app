import { useCallback } from 'react'
import { fetchCollectiblesFarmsUserDataAsync } from 'state/actions'
import collectiblesFarmsLogsApi from 'utils/calls/collectiblesFarmsLogs'
import { useCollectiblesFarmingPool } from 'hooks/useContract'
import useActiveWeb3React from '../../../hooks/useActiveWeb3React'

const nftUnstake = async (collectiblesFarmContract, tokenId) => {
  const tx = await collectiblesFarmContract.withdraw(tokenId)
  const receipt = await tx.wait()
  return receipt.status
}

const useUnstakeCollectiblesFarm = (cfId) => {
  const { account } = useActiveWeb3React()
  const collectiblesFarmContract = useCollectiblesFarmingPool(cfId)

  const handleUnstake = useCallback(
    async (tokenId: number) => {
      await nftUnstake(collectiblesFarmContract, tokenId)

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

  return { onUnstake: handleUnstake }
}

export default useUnstakeCollectiblesFarm
