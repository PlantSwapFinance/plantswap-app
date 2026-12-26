import { TransactionResponse } from 'ethers'

export type StepState = 'idle' | 'loading' | 'success' | 'fail'

interface StepHandlers {
  setState: (state: StepState) => void
  onSuccess: () => void
  onError: () => void
}

/** Sends a transaction and follows it: loading from the click on, then success once mined, or fail. */
export const sendStep = async (
  send: () => Promise<Pick<TransactionResponse, 'wait'>>,
  { setState, onSuccess, onError }: StepHandlers,
): Promise<void> => {
  setState('loading')
  try {
    const tx = await send()
    const receipt = await tx.wait()
    if (!receipt?.status) throw new Error('The transaction was reverted')
    setState('success')
    onSuccess()
  } catch (error) {
    console.error(error)
    setState('fail')
    onError()
  }
}
