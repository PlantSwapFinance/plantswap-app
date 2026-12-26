import { useEffect, useRef, useState } from 'react'
import { noop } from 'lodash'
import { TransactionResponse } from 'ethers'
import useToast from 'hooks/useToast'
import { useTranslation } from 'contexts/Localization'
import { sendStep, StepState } from 'utils/sendStep'
import useActiveWeb3React from './useActiveWeb3React'

interface State {
  approvalState: StepState
  confirmState: StepState
}

interface ApproveConfirmTransaction {
  onApprove: () => Promise<TransactionResponse>
  onConfirm: () => Promise<TransactionResponse>
  onRequiresApproval?: () => Promise<boolean>
  onSuccess: (state: State) => void
  onApproveSuccess?: (state: State) => void
}

const useApproveConfirmTransaction = ({
  onApprove,
  onConfirm,
  onRequiresApproval,
  onSuccess = noop,
  onApproveSuccess = noop,
}: ApproveConfirmTransaction) => {
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()
  const [approvalState, setApprovalState] = useState<StepState>('idle')
  const [confirmState, setConfirmState] = useState<StepState>('idle')
  const handlePreApprove = useRef(onRequiresApproval)
  const { toastError } = useToast()

  // Check if approval is necessary, re-check if account changes
  useEffect(() => {
    if (account && handlePreApprove.current) {
      handlePreApprove
        .current()
        .then((isAlreadyApproved) => {
          if (isAlreadyApproved) setApprovalState('success')
        })
        // The approve button stays: approving again does no harm
        .catch((error) => console.error('Failed to read the approval', error))
    }
  }, [account, handlePreApprove])

  const onError = () =>
    toastError(t('Error'), t('Please try again. Confirm the transaction and make sure you are paying enough gas!'))

  return {
    isApproving: approvalState === 'loading',
    isApproved: approvalState === 'success',
    isConfirming: confirmState === 'loading',
    isConfirmed: confirmState === 'success',
    // The states in this closure are those of before the click, so the new one is passed explicitly.
    handleApprove: () =>
      sendStep(onApprove, {
        setState: setApprovalState,
        onSuccess: () => onApproveSuccess({ approvalState: 'success', confirmState }),
        onError,
      }),
    handleConfirm: () =>
      sendStep(onConfirm, {
        setState: setConfirmState,
        onSuccess: () => onSuccess({ approvalState, confirmState: 'success' }),
        onError,
      }),
  }
}

export default useApproveConfirmTransaction
