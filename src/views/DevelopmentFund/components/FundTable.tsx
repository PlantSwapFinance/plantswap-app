import React from 'react'
import styled from 'styled-components'

const TableWrapper = styled.div`
  overflow-x: auto;
`

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  color: ${({ theme }) => theme.colors.text};

  th,
  td {
    padding: 8px 12px;
    text-align: left;
    white-space: nowrap;
    border-bottom: 1px solid ${({ theme }) => theme.colors.cardBorder};
  }

  thead th {
    color: ${({ theme }) => theme.colors.textSubtle};
    font-size: 12px;
    text-transform: uppercase;
  }

  tfoot th,
  tfoot td {
    font-weight: 600;
    border-bottom: none;
  }
`

const FundTable: React.FC<React.PropsWithChildren<{ label: string }>> = ({ label, children }) => (
  <TableWrapper>
    <Table aria-label={label}>{children}</Table>
  </TableWrapper>
)

export default FundTable
