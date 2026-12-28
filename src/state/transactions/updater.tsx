import { useEffect } from 'react'
import { Text, Flex, Link } from '@plantswap/uikit'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import { getBscScanLink } from 'utils'
import useToast from 'hooks/useToast'
import { useTranslation } from 'contexts/Localization'
import { useBlockNumber } from '../application/hooks'
import { checkedTransaction, finalizeTransaction, useTransactionsStore } from './store'
import { useAllTransactions } from './hooks'
import { logFinalizedTransaction } from './logTransaction'
import shouldCheck from './shouldCheck'
import translateMessage from 'utils/translateMessage'

export default function Updater(): null {
  const { library, chainId } = useActiveWeb3React()
  const { t } = useTranslation()
  const lastBlockNumber = useBlockNumber()
  const transactions = useAllTransactions()
  const { toastError, toastSuccess } = useToast()

  useEffect(() => {
    if (!chainId || !library || !lastBlockNumber) return

    const checkTransaction = async (hash: string) => {
      const response = await library.getTransactionReceipt(hash)
      if (!response) {
        checkedTransaction({ chainId, hash, blockNumber: lastBlockNumber })
        return
      }

      // This effect runs again before the answers of the last run are in, so another one can have been first.
      const transaction = useTransactionsStore.getState()[chainId]?.[hash]
      if (!transaction || transaction.receipt) return

      const receipt = {
        blockHash: response.blockHash,
        blockNumber: response.blockNumber,
        contractAddress: response.contractAddress,
        from: response.from,
        status: response.status,
        to: response.to,
        // ethers v6 receipts expose these as `.hash` / `.index` (v5: `.transactionHash` / `.transactionIndex`)
        transactionHash: response.hash,
        transactionIndex: response.index,
      }
      finalizeTransaction({ chainId, hash, receipt })

      // Log the transaction to the database, linked to the sender wallet. Never blocks the UI.
      logFinalizedTransaction({
        provider: library,
        chainId,
        hash,
        summary: transaction.summary,
        logs: (response.logs ?? []).map(({ index, address, topics, data }) => ({ index, address, topics, data })),
        receipt,
      }).catch((error) => {
        console.error(`failed to log transaction hash: ${hash}`, error)
      })

      const [toast, title] =
        receipt.status === 1 ? [toastSuccess, t('Transaction confirmed')] : [toastError, t('Transaction failed')]
      toast(
        title,
        <Flex flexDirection="column">
          <Text>
            {transaction.summary
              ? translateMessage(t, transaction.summary)
              : t('Hash: %hash%', { hash: `${hash.slice(0, 8)}...${hash.slice(58, 65)}` })}
          </Text>
          <Link external href={getBscScanLink(hash, 'transaction', chainId)}>
            {t('View on BscScan')}
          </Link>
        </Flex>,
      )
    }

    Object.keys(transactions)
      .filter((hash) => shouldCheck(lastBlockNumber, transactions[hash]))
      .forEach((hash) => {
        checkTransaction(hash).catch((error) => {
          console.error(`failed to check transaction hash: ${hash}`, error)
        })
      })
  }, [chainId, library, transactions, lastBlockNumber, t, toastSuccess, toastError])

  return null
}
