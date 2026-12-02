import { useCallback } from 'react'
import { DEFAULT_GAS_LIMIT } from 'config'
import { useCollectiblesFarm } from 'hooks/useContract'
import { useTransactionAdder } from 'state/transactions/hooks'
import { submitAndWait, OnTransactionSubmitted } from 'utils/calls'

const options = {
  gasLimit: DEFAULT_GAS_LIMIT,
}
const createCollectiblesFarm = (collectiblesFarmContract, nftAddress, rewardExtraToken, rewardExtraCut, variantIdStart, variantIdEnd, isUserRestricted, onSubmitted?: OnTransactionSubmitted) =>
  submitAndWait(
    collectiblesFarmContract.addPoolByAdmin(nftAddress, rewardExtraToken, rewardExtraCut, variantIdStart, variantIdEnd, isUserRestricted, options),
    onSubmitted,
  )

const useAddByAdminCollectiblesFarms = (nftAddress, rewardExtraToken, rewardExtraCut, variantIdStart, variantIdEnd, isUserRestricted) => {

  const collectiblesFarmContract = useCollectiblesFarm()
  const addTransaction = useTransactionAdder()

  const handleAddByAdmin = useCallback(
    async () => {
      await createCollectiblesFarm(collectiblesFarmContract, nftAddress, rewardExtraToken, rewardExtraCut, variantIdStart, variantIdEnd, isUserRestricted, (tx) =>
        addTransaction(tx, { summary: 'Add collectibles farm' }),
      )
    },
    [collectiblesFarmContract, nftAddress, rewardExtraToken, rewardExtraCut, variantIdStart, variantIdEnd, isUserRestricted, addTransaction],
  )

  return { onAddByAdmin: handleAddByAdmin }
}

export default useAddByAdminCollectiblesFarms
