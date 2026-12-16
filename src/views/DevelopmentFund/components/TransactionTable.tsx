import React from 'react'
import styled from 'styled-components'

const TableWrapper = styled.div`
  overflow-x: auto;
`

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  color: ({theme}) => theme.colors.text;

  th,
  td {
    padding: 8px;
    text-align: left;
    border-bottom: 1px solid ({theme}) => theme.colors.inputSecondary;
  }
  th {
    color: ({theme}) => theme.colors.textSubtle;
    font-weight: 600;
  }
`

export const shortTransaction = (hash: string) => `${hash.slice(0, 10)}…${hash.slice(-6)}`

export const formatTransactionDate = (timestamp: string) =>
  new Date(timestamp).toLocaleDateString(undefined, { timeZone: 'UTC' })

const TransactionTable: React.FC<React.PropsWithChildren<{ label: string }>> = ({ label, children }) => (
  <TableWrapper>
    <Table aria-label={label}>{children}</Table>
  </TableWrapper>
)

export default TransactionTable
