import { useCallback, useState } from 'react'
import { useTranslation } from 'contexts/Localization'
import useToast from 'hooks/useToast'
import { getTxErrorToast, isWalletRpcError } from 'utils/txError'
import { setupNetwork } from 'utils/wallet'

/** Sends a transaction from a button: says while it is pending, and tells the user why it failed. */
const useWalletTransaction = () => {
  const { t } = useTranslation()
  const { toastError } = useToast()
  const [isPending, setIsPending] = useState(false)

  /** Resolves to whether the transaction went through. */
  const send = useCallback(
    async (transaction: () => Promise<unknown>): Promise<boolean> => {
      setIsPending(true)
      try {
        await transaction()
        return true
      } catch (error) {
        console.error(error)
        if (isWalletRpcError(error)) {
          // Push known-good BSC RPC URLs into the wallet when possible (helps new /
          // misconfigured networks; MetaMask may ignore updates to an existing chain).
          await setupNetwork()
        }
        const { title, description } = getTxErrorToast(error)
        toastError(t(title), t(description))
        return false
      } finally {
        setIsPending(false)
      }
    },
    [t, toastError],
  )

  return { send, isPending }
}

export default useWalletTransaction
