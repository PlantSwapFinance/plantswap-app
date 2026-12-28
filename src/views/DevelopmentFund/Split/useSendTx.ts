import { useCallback, useState } from 'react'
import type { JsonRpcSigner, TransactionResponse } from 'ethers'
import { useTranslation } from 'contexts/Localization'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import useToast from 'hooks/useToast'
import { useTransactionAdder } from 'state/transactions/hooks'
import { submitAndWait } from 'utils/calls/farms'
import { getSigner } from 'utils'
import translateMessage from 'utils/translateMessage'

/** The most useful message in a failed call: the contract's custom error name when ethers decoded one. */
export const getErrorMessage = (error: any): string => {
  const revert = error?.revert ?? error?.error?.revert
  if (revert?.name) return revert.args?.length ? `${revert.name}(${revert.args.join(', ')})` : revert.name
  return error?.reason ?? error?.shortMessage ?? error?.message ?? String(error)
}

/**
 * Sends one transaction built from the connected wallet's signer, records it in the transaction list,
 * waits for it to be mined and toasts the outcome. `pending` is the key of the transaction in flight.
 */
const useSendTx = () => {
  const { t } = useTranslation()
  const { library, account } = useActiveWeb3React()
  const addTransaction = useTransactionAdder()
  const { toastSuccess, toastError } = useToast()
  const [pending, setPending] = useState<string | null>(null)

  const send = useCallback(
    async (key: string, summary: string, build: (signer: JsonRpcSigner) => Promise<TransactionResponse>) => {
      setPending(key)
      try {
        const signer = await getSigner(library, account)
        await submitAndWait(build(signer), (tx) => addTransaction(tx, { summary }))
        toastSuccess(t('Transaction confirmed'), translateMessage(t, summary))
        return true
      } catch (error) {
        console.error(error)
        toastError(t('Transaction failed'), getErrorMessage(error))
        return false
      } finally {
        setPending(null)
      }
    },
    [library, account, addTransaction, toastSuccess, toastError, t],
  )

  return { send, pending }
}

export default useSendTx
