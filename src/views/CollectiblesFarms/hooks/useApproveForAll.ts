import { useCallback, useState } from 'react'
import { Contract, MaxUint256 } from 'ethers'
import { useAppDispatch } from 'state'
import { updateUserAllowance } from 'state/actions'
import { useTranslation } from 'contexts/Localization'
import useToast from 'hooks/useToast'
import { useTransactionAdder } from 'state/transactions/hooks'
import { submitAndWait } from 'utils/calls'
import useActiveWeb3React from '../../../hooks/useActiveWeb3React'

export const useApproveCollectiblesFarmForAll = (collectiblesFarmingPoolContract: Contract, cfId) => {
  const [requestedApproval, setRequestedApproval] = useState(false)
  const { toastSuccess, toastError } = useToast()
  const { t } = useTranslation()
  const dispatch = useAppDispatch()
  const { account } = useActiveWeb3React()
  const addTransaction = useTransactionAdder()

  const handleApprove = useCallback(async () => {
    try {
      setRequestedApproval(true)
      // ethers v6 tx.wait() throws if the transaction reverts, so resolving means it succeeded
      await submitAndWait(
        collectiblesFarmingPoolContract.setApprovalForAll(collectiblesFarmingPoolContract, MaxUint256),
        (tx) => addTransaction(tx, { summary: 'Enable collectibles farm' }),
      )

      dispatch(updateUserAllowance(cfId, account))
      toastSuccess(t('Contract Enabled'), t('You can now stake in thecollectiblesFarm!'))
    } catch (e) {
      console.error(e)
      toastError(t('Error'), t('Please try again. Confirm the transaction and make sure you are paying enough gas!'))
    } finally {
      setRequestedApproval(false)
    }
  }, [account, dispatch, collectiblesFarmingPoolContract, cfId, t, toastError, toastSuccess, addTransaction])

  return { handleApprove, requestedApproval }
}
