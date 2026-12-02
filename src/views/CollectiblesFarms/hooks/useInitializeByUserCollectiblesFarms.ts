import { useCallback } from 'react'
import { DEFAULT_GAS_LIMIT } from 'config'
import BigNumber from 'bignumber.js'
import { useCollectiblesFarm } from 'hooks/useContract'
import { useTransactionAdder } from 'state/transactions/hooks'
import { submitAndWait, OnTransactionSubmitted } from 'utils/calls'

const options = {
  gasLimit: DEFAULT_GAS_LIMIT,
}
const initializeCollectiblesFarm = (collectiblesFarmContract, collectiblesFarmId, amount, onSubmitted?: OnTransactionSubmitted) =>
  submitAndWait(
    collectiblesFarmContract.initializePoolByUser(collectiblesFarmId, new BigNumber(amount).times(new BigNumber(10).pow(18)).toString(), options),
    onSubmitted,
  )

const useInitializeByUserCollectiblesFarms = (collectiblesFarmId, amount) => {
  const collectiblesFarmContract = useCollectiblesFarm()
  const addTransaction = useTransactionAdder()

  const handleInitialize = useCallback(
    async () => {
      await initializeCollectiblesFarm(collectiblesFarmContract, collectiblesFarmId, amount, (tx) =>
        addTransaction(tx, { summary: 'Initialize collectibles farm' }),
      )
    },
    [collectiblesFarmContract, collectiblesFarmId, amount, addTransaction],
  )

  return { onInitializeByUser: handleInitialize }
}

export default useInitializeByUserCollectiblesFarms
