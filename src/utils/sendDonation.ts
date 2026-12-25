import type { Currency, CurrencyAmount } from '@pancakeswap/sdk'
import type { Signer, TransactionResponse } from 'ethers'
import { callWithEstimateGas } from './calls/estimateGas'
import { getBep20Contract } from './contractHelpers'

/**
 * Transfers `amount` of BNB or of a BEP-20 token to `recipient`. Without a fallback gas limit, a token
 * transfer that would revert throws before the wallet opens.
 */
export const sendDonation = async (
  signer: Signer,
  amount: CurrencyAmount<Currency>,
  recipient: string,
): Promise<TransactionResponse> => {
  const { currency, quotient } = amount
  if (currency.isNative) return signer.sendTransaction({ to: recipient, value: quotient })
  return callWithEstimateGas(getBep20Contract(currency.wrapped.address, signer), 'transfer', [recipient, quotient])
}
