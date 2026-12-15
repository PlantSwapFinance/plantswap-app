import React, { useEffect, useState } from 'react'
import styled from 'styled-components'
import { formatUnits } from 'ethers'
import { Link, Skeleton, Text } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import { getBscScanLink } from 'utils'
import { BurnEventRow, readBurnEvents } from 'utils/calls/burnEvents'

const PLANT_DECIMALS = 18

const formatPlant = (raw: bigint) =>
  Number(formatUnits(raw, PLANT_DECIMALS)).toLocaleString(undefined, { maximumFractionDigits: 2 })

const shortTx = (hash: string) => `${hash.slice(0, 10)}…${hash.slice(-6)}`

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  color: ${({ theme }) => theme.colors.text};

  th,
  td {
    padding: 8px;
    text-align: left;
    border-bottom: 1px solid ${({ theme }) => theme.colors.inputSecondary};
  }
  th {
    color: ${({ theme }) => theme.colors.textSubtle};
    font-weight: 600;
  }
`

/** Every PLANT burn recorded in the database, newest first, with the total burned. */
const BurnLog: React.FC = () => {
  const { t } = useTranslation()
  const [events, setEvents] = useState<BurnEventRow[] | null>(null)
  const [failed, setFailed] = useState(false)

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

  const newestFirst = [...events].sort(
    (a, b) => new Date(b.data.burnedAt).getTime() - new Date(a.data.burnedAt).getTime(),
  )
  const total = events.reduce((sum, event) => sum + BigInt(event.data.amount), 0n)

  return (
    <>
      <Text bold mb="16px">
        {t('Total burned: %amount% PLANT', { amount: formatPlant(total) })}
      </Text>
      <Table>
        <thead>
          <tr>
            <th>{t('Date')}</th>
            <th>{t('PLANT burned')}</th>
            <th>{t('Transaction')}</th>
          </tr>
        </thead>
        <tbody>
          {newestFirst.map(({ id, data }) => (
            <tr key={id}>
              <td>{new Date(data.burnedAt).toLocaleDateString()}</td>
              <td>{formatPlant(BigInt(data.amount))}</td>
              <td>
                <Link external href={getBscScanLink(data.txHash, 'transaction')}>
                  {shortTx(data.txHash)}
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </>
  )
}

export default BurnLog
