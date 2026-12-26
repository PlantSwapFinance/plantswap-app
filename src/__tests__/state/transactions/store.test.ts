import { ChainId } from '@pancakeswap/sdk'
import {
  addTransaction,
  checkedTransaction,
  clearAllTransactions,
  finalizeTransaction,
  useTransactionsStore,
} from 'state/transactions/store'

const chainId = ChainId.BSC
const hash = '0x0'
const id = { chainId, hash }
const tx = { ...id, summary: 'hello world', approval: { tokenAddress: 'abc', spender: 'def' }, from: 'abc' }
const receipt = {
  status: 1,
  transactionIndex: 1,
  transactionHash: hash,
  to: '0x0',
  from: '0x0',
  contractAddress: '0x0',
  blockHash: '0x0',
  blockNumber: 1,
}
const getTransaction = () => useTransactionsStore.getState()[chainId]?.[hash]

describe('transactions store', () => {
  beforeEach(() => useTransactionsStore.setState({}, true))

  it('adds a transaction once', () => {
    const beforeTime = new Date().getTime()
    addTransaction(tx)
    const { addedTime, ...details } = getTransaction()
    expect(details).toEqual({ hash, summary: tx.summary, approval: tx.approval, from: tx.from })
    expect(addedTime).toBeGreaterThanOrEqual(beforeTime)
    expect(() => addTransaction(tx)).toThrow('Attempted to add existing transaction.')
  })

  it('stores the receipt', () => {
    addTransaction(tx)
    const beforeTime = new Date().getTime()
    finalizeTransaction({ ...id, receipt })
    expect(getTransaction().summary).toEqual('hello world')
    expect(getTransaction().receipt).toEqual(receipt)
    expect(getTransaction().confirmedTime).toBeGreaterThanOrEqual(beforeTime)
  })

  it('stores the last block it was checked at', () => {
    addTransaction(tx)
    checkedTransaction({ ...id, blockNumber: 3 })
    checkedTransaction({ ...id, blockNumber: 1 })
    expect(getTransaction().lastCheckedBlockNumber).toEqual(3)
  })

  it('ignores the updates of a transaction it does not have', () => {
    finalizeTransaction({ ...id, receipt })
    checkedTransaction({ ...id, blockNumber: 1 })
    expect(useTransactionsStore.getState()).toEqual({})
  })

  it('clears the transactions of one chain', () => {
    addTransaction(tx)
    addTransaction({ ...tx, chainId: ChainId.BSC_TESTNET })
    clearAllTransactions({ chainId })
    const state = useTransactionsStore.getState()
    expect(state[chainId]).toEqual({})
    expect(Object.keys(state[ChainId.BSC_TESTNET])).toEqual([hash])
  })
})
