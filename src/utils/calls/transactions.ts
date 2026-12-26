// Transactions
//
// Logs the on-chain transactions sent from the app. Logging must never break the app,
// so every call swallows errors (including the 404 in dev, where Netlify functions don't run)
// and resolves to null, or to no rows.

import { FunctionRow, functionTable, postJson } from './netlifyFunctions'

const transactions = functionTable<object>('transactions')

const createTransaction = (data: object) => transactions.create(data).catch((): FunctionRow => null)

// Events of one transaction, sent as one array (created in order by the function).
const createEvents = (events: object[]) =>
  postJson<FunctionRow[]>('events-create', events).catch((): FunctionRow[] => null)

const readTransaction = (refId: string) => transactions.read(refId).catch((): FunctionRow => null)

const readTransactionsByUserId = (userId: string) =>
  transactions.readBy('userId', userId).catch((): FunctionRow[] => [])

const readTransactionsByTxHash = (txHash: string) =>
  transactions.readBy('txHash', txHash).catch((): FunctionRow[] => [])

export default {
  createTransaction,
  createEvents,
  readTransaction,
  readTransactionsByUserId,
  readTransactionsByTxHash,
}
