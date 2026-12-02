import { useCallback } from 'react'
import { useAppDispatch } from 'state'
import { updateUserStakedBalance, updateUserBalance } from 'state/actions'
import collectiblesFarmsLogsApi from 'utils/calls/collectiblesFarmsLogs'
import { COLLECTIBLESFARM_GAS_LIMIT } from 'config'
import { useCollectiblesFarmingPool } from 'hooks/useContract'
import { useTransactionAdder } from 'state/transactions/hooks'
import { callWithEstimateGas, submitAndWait, OnTransactionSubmitted } from 'utils/calls'
import useActiveWeb3React from '../../../hooks/useActiveWeb3React'

const options = {
  fallbackGasLimit: COLLECTIBLESFARM_GAS_LIMIT,
}
const nftDeposit = (collectiblesFarmContract, tokenId, onSubmitted?: OnTransactionSubmitted) =>
  submitAndWait(callWithEstimateGas(collectiblesFarmContract, 'deposit', [tokenId], options), onSubmitted)

const useCollectiblesFarmStake = (cfId) => {
  const dispatch = useAppDispatch()
  const { account } = useActiveWeb3React()
  const collectiblesFarmContract = useCollectiblesFarmingPool(cfId)
  const addTransaction = useTransactionAdder()

  const handleStake = useCallback(
    async (tokenId: number) => {
      await nftDeposit(collectiblesFarmContract, tokenId, (tx) =>
        addTransaction(tx, { summary: `Stake collectible #${tokenId}` }),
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
    },
    [account, dispatch, collectiblesFarmContract, cfId, addTransaction],
  )

  return { onStake: handleStake }
}

export default useCollectiblesFarmStake
