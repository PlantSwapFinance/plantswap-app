import { useCallback } from 'react'
// import BigNumber from 'bignumber.js'
import { useAppDispatch } from 'state'
import { updateUserStakedBalance, updateUserBalance, updateUserPendingReward } from 'state/actions'
import collectiblesFarmsLogsApi from 'utils/calls/collectiblesFarmsLogs'
import { useCollectiblesFarmingPool } from 'hooks/useContract'
import { useTransactionAdder } from 'state/transactions/hooks'
import { submitAndWait, OnTransactionSubmitted } from 'utils/calls'
import useActiveWeb3React from '../../../hooks/useActiveWeb3React'

const nftUnstake = (collectiblesFarmContract, tokenId, onSubmitted?: OnTransactionSubmitted) =>
  submitAndWait(collectiblesFarmContract.withdraw(tokenId), onSubmitted)

const useUnstakeCollectiblesFarm = (cfId) => {
  const dispatch = useAppDispatch()
  const { account } = useActiveWeb3React()
  const collectiblesFarmContract = useCollectiblesFarmingPool(cfId)
  const addTransaction = useTransactionAdder()

  const handleUnstake = useCallback(
    async (tokenId: number) => {
      await nftUnstake(collectiblesFarmContract, tokenId, (tx) =>
        addTransaction(tx, { summary: `Unstake collectible #${tokenId}` }),
      )

      collectiblesFarmsLogsApi.readCollectiblesFarmsLogByAddress(account).then((userFarmCollectibles) => {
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

      dispatch(updateUserStakedBalance(cfId, account))
      dispatch(updateUserBalance(cfId, account))
      dispatch(updateUserPendingReward(cfId, account))
    },
    [account, dispatch, collectiblesFarmContract, cfId, addTransaction],
  )

  return { onUnstake: handleUnstake }
}

export default useUnstakeCollectiblesFarm
