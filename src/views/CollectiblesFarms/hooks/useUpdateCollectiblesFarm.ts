import { useCallback } from 'react'
import { useAppDispatch } from 'state'
import { updateUserBalance, updateUserPendingReward } from 'state/actions'
import { useCollectiblesFarmingPool } from 'hooks/useContract'
import { VERTICALGARDEN_GAS_LIMIT } from 'config'
import { useTransactionAdder } from 'state/transactions/hooks'
import { submitAndWait, OnTransactionSubmitted } from 'utils/calls'
import useActiveWeb3React from '../../../hooks/useActiveWeb3React'

const options = {
  gasLimit: VERTICALGARDEN_GAS_LIMIT,
}

const updateCollectiblesFarm = (collectiblesFarmContract, onSubmitted?: OnTransactionSubmitted) =>
  submitAndWait(collectiblesFarmContract.updateGarden(options), onSubmitted)

const useUpdateCollectiblesFarm = (cfId) => {
  const dispatch = useAppDispatch()
  const { account } = useActiveWeb3React()
  const collectiblesFarmContract = useCollectiblesFarmingPool(cfId)
  const addTransaction = useTransactionAdder()

  const handleUpdate = useCallback(async () => {
    await updateCollectiblesFarm(collectiblesFarmContract, (tx) =>
      addTransaction(tx, { summary: 'Update collectibles farm' }),
    )
    dispatch(updateUserPendingReward(cfId, account))
    dispatch(updateUserBalance(cfId, account))
  }, [account, dispatch, collectiblesFarmContract, cfId, addTransaction])

  return { onUpdate: handleUpdate }
}

export default useUpdateCollectiblesFarm
