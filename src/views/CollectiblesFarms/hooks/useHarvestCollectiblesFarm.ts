import { useCallback } from 'react'
import { useAppDispatch } from 'state'
import { updateUserBalance, updateUserPendingReward } from 'state/actions'
import { useCollectiblesFarmingPool } from 'hooks/useContract'
import { VERTICALGARDEN_GAS_LIMIT } from 'config'
import { useTransactionAdder } from 'state/transactions/hooks'
import { callWithEstimateGas, submitAndWait, OnTransactionSubmitted } from 'utils/calls'
import useActiveWeb3React from '../../../hooks/useActiveWeb3React'

const options = {
  fallbackGasLimit: VERTICALGARDEN_GAS_LIMIT,
}

const harvestCollectiblesFarm = (collectiblesFarmContract, onSubmitted?: OnTransactionSubmitted) =>
  submitAndWait(callWithEstimateGas(collectiblesFarmContract, 'harvestGarden', [], options), onSubmitted)

const useCollectiblesFarmHarvest = (cfId) => {
  const dispatch = useAppDispatch()
  const { account } = useActiveWeb3React()
  const collectiblesFarmContract = useCollectiblesFarmingPool(cfId)
  const addTransaction = useTransactionAdder()

  const handleHarvest = useCallback(async () => {
    await harvestCollectiblesFarm(collectiblesFarmContract, (tx) =>
      addTransaction(tx, { summary: 'Harvest collectibles farm rewards' }),
    )
    dispatch(updateUserPendingReward(cfId, account))
    dispatch(updateUserBalance(cfId, account))
  }, [account, dispatch, collectiblesFarmContract, cfId, addTransaction])

  return { onReward: handleHarvest }
}

export default useCollectiblesFarmHarvest
