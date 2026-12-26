import { create } from 'zustand'
import { devtools, persist } from 'zustand/middleware'
import { ChainId } from '@pancakeswap/sdk'
import { createPersistConfig } from '../persistence/persist'

export interface SerializableTransactionReceipt {
  to: string
  from: string
  contractAddress: string
  transactionIndex: number
  blockHash: string
  transactionHash: string
  blockNumber: number
  status?: number
}

export interface TransactionDetails {
  hash: string
  approval?: { tokenAddress: string; spender: string }
  summary?: string
  claim?: { recipient: string }
  receipt?: SerializableTransactionReceipt
  lastCheckedBlockNumber?: number
  addedTime: number
  confirmedTime?: number
  from: string
}

export interface TransactionState {
  [chainId: number]: {
    [txHash: string]: TransactionDetails
  }
}

export const initialState: TransactionState = {}

const now = () => new Date().getTime()

export const useTransactionsStore = create<TransactionState>()(
  devtools(
    persist(() => initialState, createPersistConfig<TransactionState>('transactions')),
    { name: 'transactions' },
  ),
)

/** Changes a transaction the store knows. Does nothing for any other. */
const updateTransaction = (
  { chainId, hash }: { chainId: ChainId; hash: string },
  getChanges: (tx: TransactionDetails) => Partial<TransactionDetails>,
  actionName: string,
): void => {
  useTransactionsStore.setState(
    (state) => {
      const tx = state[chainId]?.[hash]
      return tx ? { [chainId]: { ...state[chainId], [hash]: { ...tx, ...getChanges(tx) } } } : state
    },
    false,
    actionName,
  )
}

export const addTransaction = ({
  chainId,
  ...details
}: Pick<TransactionDetails, 'hash' | 'from' | 'approval' | 'claim' | 'summary'> & { chainId: ChainId }): void => {
  useTransactionsStore.setState(
    (state) => {
      if (state[chainId]?.[details.hash]) {
        throw Error('Attempted to add existing transaction.')
      }
      return { [chainId]: { ...state[chainId], [details.hash]: { ...details, addedTime: now() } } }
    },
    false,
    'transactions/addTransaction',
  )
}

export const clearAllTransactions = ({ chainId }: { chainId: ChainId }): void => {
  useTransactionsStore.setState(
    (state) => (state[chainId] ? { [chainId]: {} } : state),
    false,
    'transactions/clearAllTransactions',
  )
}

export const checkedTransaction = ({
  blockNumber,
  ...id
}: {
  chainId: ChainId
  hash: string
  blockNumber: number
}): void => {
  updateTransaction(
    id,
    (tx) => ({ lastCheckedBlockNumber: Math.max(blockNumber, tx.lastCheckedBlockNumber ?? 0) }),
    'transactions/checkedTransaction',
  )
}

export const finalizeTransaction = ({
  receipt,
  ...id
}: {
  chainId: ChainId
  hash: string
  receipt: SerializableTransactionReceipt
}): void => {
  updateTransaction(id, () => ({ receipt, confirmedTime: now() }), 'transactions/finalizeTransaction')
}
