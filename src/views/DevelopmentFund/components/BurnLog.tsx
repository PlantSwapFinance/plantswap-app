import React, { useEffect, useState } from 'react'
import { formatUnits } from 'ethers'
import { LinkExternal, Skeleton, Text } from '@plantswap/uikit'
import { BurnDissolve } from 'components/Effects3D'
import InternalLink from 'components/Links'
import { BURN_ISOLATED_WALLET, BURN_WALLET } from 'config/constants/fundWallets'
import { useTranslation } from 'contexts/Localization'
import { getBscScanLink } from 'utils'
import truncateWalletAddress from 'utils/truncateWalletAddress'
import { BurnEventRow, readBurnEvents } from 'utils/calls/burnEvents'
import SortableHeader, { Sort } from './SortableHeader'
import FundTable from './FundTable'
import { formatTransactionDate, shortTransaction } from './transactionDisplay'

type SortKey = 'date' | 'amount' | 'wallet' | 'transaction'

const formatPlant = (raw: bigint) =>
  Number(formatUnits(raw, 18)).toLocaleString(undefined, { maximumFractionDigits: 2 })

const getBurnWalletLabel = (address?: string) => {
  const wallet = address?.toLowerCase()
  if (wallet === BURN_WALLET.toLowerCase()) return 'Main burn wallet'
  if (wallet === BURN_ISOLATED_WALLET.toLowerCase()) return 'Isolated burn wallet'
  return undefined
}

/** Every PLANT burn recorded in the database, newest first by default. */
const BurnLog: React.FC = () => {
  const { t } = useTranslation()
  const [events, setEvents] = useState<BurnEventRow[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [sort, setSort] = useState<Sort<SortKey>>({ key: 'date', direction: 'desc' })

  useEffect(() => {
    let active = true
    readBurnEvents()
      .then((rows) => {
        if (active) setEvents(rows)
      })
      .catch((error) => {
        console.error(error)
        if (active) setFailed(true)
      })
    return () => {
      active = false
    }
  }, [])

  if (failed) return <Text color="failure">{t('The burn log could not be loaded.')}</Text>
  if (!events) return <Skeleton height="120px" />
  if (!events.length) return <Text color="textSubtle">{t('No burns recorded yet.')}</Text>

  const onSort = (key: SortKey) =>
    setSort((prev) => ({ key, direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc' }))

  const rows = events.map(({ id, data }) => {
    const wallet = data.burnerAddress ?? (getBurnWalletLabel(data.fromAddress) ? data.fromAddress : undefined)
    const walletLabel = getBurnWalletLabel(wallet)
    return {
      id,
      date: data.burnedAt,
      timestamp: Date.parse(data.burnedAt),
      txHash: data.txHash,
      logIndex: data.logIndex,
      amount: BigInt(data.amount),
      wallet,
      walletName: walletLabel ? t(walletLabel) : undefined,
    }
  })

  const sorted = rows.sort((a, b) => {
    let order: number
    switch (sort.key) {
      case 'amount':
        order = a.amount < b.amount ? -1 : Number(a.amount > b.amount)
        break
      case 'wallet':
        if (!a.wallet || !b.wallet) return Number(!a.wallet) - Number(!b.wallet)
        order = (a.walletName ?? a.wallet).localeCompare(b.walletName ?? b.wallet)
        break
      case 'transaction':
        order = a.txHash.localeCompare(b.txHash) || a.logIndex - b.logIndex
        break
      default:
        order = a.timestamp - b.timestamp
    }
    return sort.direction === 'asc' ? order : -order
  })
  const total = rows.reduce((sum, row) => sum + row.amount, 0n)

  return (
    <>
      <Text bold mb="16px">
        {t('Total burned: %amount% PLANT', { amount: formatPlant(total) })}
        <BurnDissolve />
      </Text>
      <FundTable label={t('Burn log')}>
        <thead>
          <tr>
            <SortableHeader label={t('Date')} sortKey="date" sort={sort} onSort={onSort} />
            <SortableHeader label={t('PLANT burned')} sortKey="amount" sort={sort} onSort={onSort} />
            <SortableHeader label={t('Burner wallet')} sortKey="wallet" sort={sort} onSort={onSort} />
            <SortableHeader label={t('Transaction')} sortKey="transaction" sort={sort} onSort={onSort} />
          </tr>
        </thead>
        <tbody>
          {sorted.map(({ id, date, amount, wallet, walletName, txHash }) => (
            <tr key={id}>
              <td>
                <time dateTime={date}>{formatTransactionDate(date)}</time>
              </td>
              <td>{formatPlant(amount)}</td>
              <td>
                {wallet && walletName && (
                  <InternalLink to={`/developmentfund/split?wallet=${wallet}`} title={wallet}>
                    {walletName}
                  </InternalLink>
                )}
                {wallet && !walletName && (
                  <LinkExternal href={getBscScanLink(wallet, 'address')} title={wallet}>
                    {truncateWalletAddress(wallet)}
                  </LinkExternal>
                )}
                {!wallet && t('Unknown')}
              </td>
              <td>
                <LinkExternal href={getBscScanLink(txHash, 'transaction')}>{shortTransaction(txHash)}</LinkExternal>
              </td>
            </tr>
          ))}
        </tbody>
      </FundTable>
    </>
  )
}

export default BurnLog
