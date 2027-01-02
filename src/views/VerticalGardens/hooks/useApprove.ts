import { useCallback, useState } from 'react'
import { Contract, MaxUint256 } from 'ethers'
import { vgupdateUserAllowance, vgupdateUserAllowancePlant } from 'state/actions'
import { useTranslation } from 'contexts/Localization'
import useToast from 'hooks/useToast'
import { useTransactionAdder } from 'state/transactions/hooks'
import { submitAndWait } from 'utils/calls'
import { isUserRejected } from 'utils/txError'
import useActiveWeb3React from '../../../hooks/useActiveWeb3React'

/**
 * Approves the vertical garden contract to spend one of the user's tokens.
 *
 * @param tokenContract ERC20 contract of the token to approve: the staking token, or PLANT
 * @param verticalGardenContractAddress address of the vertical garden (the spender)
 * @param vgId id of the vertical garden, used to refresh the stored allowance
 * @param symbol symbol of the token to approve
 * @param isPlant whether the token is the PLANT the garden pays, and not its staking token
 * @param successMessage shown once the approval is confirmed
 */
export const useApproveVerticalGarden = (
  tokenContract: Contract,
  verticalGardenContractAddress: string,
  vgId,
  symbol: string,
  isPlant: boolean,
  successMessage: string,
) => {
  const [requestedApproval, setRequestedApproval] = useState(false)
  const { toastSuccess, toastError, toastInfo } = useToast()
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()
  const addTransaction = useTransactionAdder()

  const handleApprove = useCallback(async () => {
    try {
      setRequestedApproval(true)
      // ethers v6 tx.wait() throws if the transaction reverts
      await submitAndWait(tokenContract.approve(verticalGardenContractAddress, MaxUint256), (tx) =>
        addTransaction(tx, {
          summary: `Approve ${symbol} for Vertical Garden`,
          approval: { tokenAddress: String(tokenContract.target), spender: verticalGardenContractAddress },
        }),
      )

      await (isPlant ? vgupdateUserAllowancePlant : vgupdateUserAllowance)(vgId, account)
      toastSuccess(t('Contract Enabled'), successMessage)
    } catch (e) {
      console.error(e)
      if (isUserRejected(e)) {
        toastInfo(t('Approval cancelled'), t('You cancelled the request in your wallet.'))
      } else {
        toastError(t('Error'), t('Please try again. Confirm the transaction and make sure you are paying enough gas!'))
      }
    } finally {
      setRequestedApproval(false)
    }
  }, [
    account,
    tokenContract,
    verticalGardenContractAddress,
    vgId,
    symbol,
    isPlant,
    successMessage,
    t,
    toastError,
    toastInfo,
    toastSuccess,
    addTransaction,
  ])

  return { handleApprove, requestedApproval }
}
