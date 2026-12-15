import transactionsCall from 'utils/calls/transactions'
import { decodeCall } from './decode'
import type { SerializableTransactionReceipt } from './store'

interface TransactionSource {
  getTransaction: (hash: string) => Promise<{ to: string | null; data: string } | null>
}

/**
 * Saves a finished transaction to the database, linked to the sender wallet (users.user_id).
 * Called once the receipt is known, so the status and block are final. Upserts on the hash,
 * so a repeated call for the same transaction only refreshes the row.
 */
export const logFinalizedTransaction = async ({
  provider,
  chainId,
  hash,
  summary,
  receipt,
}: {
  provider: TransactionSource
  chainId: number
  hash: string
  summary?: string
  receipt: SerializableTransactionReceipt
}): Promise<void> => {
  const transaction = await provider.getTransaction(hash)
  const decoded = decodeCall(transaction?.to ?? receipt.to, transaction?.data ?? '0x', chainId)

  await transactionsCall.createTransaction({
    txHash: hash,
    userId: receipt.from,
    chainId,
    contractAddress: decoded.contractAddress,
    contractName: decoded.contractName,
    action: decoded.action,
    params: decoded.params,
    summary,
    status: receipt.status === 0 ? 'failed' : 'success',
    blockNumber: receipt.blockNumber,
  })
}
