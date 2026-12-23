import { useCallback, useState } from 'react'
import type { Currency, CurrencyAmount } from '@pancakeswap/sdk'
import { DEVELOPMENT_FUND_WALLET } from 'config/constants/fundWallets'
import { useTranslation } from 'contexts/Localization'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import { useTransactionAdder } from 'state/transactions/hooks'
import { getSigner } from 'utils'
import { sendDonation } from 'utils/sendDonation'
import { getTxErrorToast } from 'utils/txError'

interface DonationState {
  attemptingTxn: boolean
  txHash?: string
  errorMessage?: string
}

const IDLE: DonationState = { attemptingTxn: false }

/** Sends `amount` from the connected wallet straight to the Development Fund wallet. */
const useDonate = (amount: CurrencyAmount<Currency> | undefined, onSent: () => void) => {
  const { t } = useTranslation()
  const { account, library } = useActiveWeb3React()
  const addTransaction = useTransactionAdder()
  const [state, setState] = useState<DonationState>(IDLE)

  const reset = useCallback(() => setState(IDLE), [])

  const donate = useCallback(async () => {
    if (!amount || !account) return
    setState({ attemptingTxn: true })
    try {
      const signer = await getSigner(library, account)
      const tx = await sendDonation(signer, amount, DEVELOPMENT_FUND_WALLET)
      addTransaction(tx, {
        summary: `Donate ${amount.toSignificant(6)} ${amount.currency.symbol} to the Development Fund`,
      })
      setState({ attemptingTxn: false, txHash: tx.hash })
      onSent()
    } catch (error) {
      console.error('Donation failed', error)
      setState({ attemptingTxn: false, errorMessage: t(getTxErrorToast(error).description) })
    }
  }, [account, addTransaction, amount, library, onSent, t])

  return { ...state, donate, reset }
}

export default useDonate
