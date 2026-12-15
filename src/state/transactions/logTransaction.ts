import transactionsCall from 'utils/calls/transactions'
import { decodeCall, decodeEvents, RawLog } from './decode'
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
  logs = [],
}: {
  provider: TransactionSource
  chainId: number
  hash: string
  summary?: string
  receipt: SerializableTransactionReceipt
  logs?: RawLog[]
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

  // Every event of the transaction, after its row (the events reference it). The database fills
  // the sender of each event from the transaction, which drives the per-user counters.
  if (logs.length > 0) {
    await transactionsCall.createEvents(
      decodeEvents(logs, chainId).map((event) => ({
        txHash: hash,
        logIndex: event.logIndex,
        contractAddress: event.contractAddress,
        contractName: event.contractName,
        eventName: event.eventName,
        args: event.args,
        blockNumber: receipt.blockNumber,
      })),
    )
  }
}
