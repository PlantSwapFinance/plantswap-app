import { useState } from 'react'
import { LinkExternal } from '@plantswap/uikit'
import donations, { Donation } from 'config/constants/donations'
import { useTranslation } from 'contexts/Localization'
import SortableHeader, { Sort } from './SortableHeader'
import FundTable from './FundTable'
import { formatTransactionDate, shortTransaction } from './transactionDisplay'

type SortKey = keyof Donation

const formatUsd = (amount: number) => amount.toLocaleString(undefined, { style: 'currency', currency: 'USD' })

const DonationTable = () => {
  const { t } = useTranslation()
  const [sort, setSort] = useState<Sort<SortKey>>({ key: 'date', direction: 'desc' })
  const onSort = (key: SortKey) =>
    setSort((prev) => ({ key, direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc' }))

  const sorted = [...donations].sort((a, b) => {
    const { key, direction } = sort
    const order = key === 'amountUsd' ? a.amountUsd - b.amountUsd : a[key].localeCompare(b[key])
    return direction === 'asc' ? order : -order
  })
  const total = donations.reduce((sum, donation) => sum + donation.amountUsd, 0)

  return (
    <FundTable label={t('Donations on-chain')}>
      <thead>
        <tr>
          <SortableHeader label={t('Date')} sortKey="date" sort={sort} onSort={onSort} />
          <SortableHeader label={t('Recipient')} sortKey="recipient" sort={sort} onSort={onSort} />
          <SortableHeader label={t('Amount (USD)')} sortKey="amountUsd" sort={sort} onSort={onSort} />
          <SortableHeader label={t('Chain')} sortKey="chain" sort={sort} onSort={onSort} />
          <SortableHeader label={t('Transaction')} sortKey="txUrl" sort={sort} onSort={onSort} />
        </tr>
      </thead>
      <tbody>
        {sorted.map(({ date, recipient, amountUsd, chain, txUrl }) => (
          <tr key={txUrl}>
            <td>
              <time dateTime={date}>{formatTransactionDate(date)}</time>
            </td>
            <td>{recipient}</td>
            <td>{formatUsd(amountUsd)}</td>
            <td>{chain}</td>
            <td>
              <LinkExternal href={txUrl}>{shortTransaction(txUrl.slice(txUrl.lastIndexOf('/') + 1))}</LinkExternal>
            </td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <th scope="row" colSpan={2}>
            {t('Total')}
          </th>
          <td colSpan={3}>{formatUsd(total)}</td>
        </tr>
      </tfoot>
    </FundTable>
  )
}

export default DonationTable
