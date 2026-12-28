import React, { useState } from 'react'
import styled from 'styled-components'
import BigNumber from 'bignumber.js'
import { Box, Button, Flex, Text } from '@plantswap/uikit'
import { farmsConfig } from 'config/constants'
import { useTranslation } from 'contexts/Localization'
import { getAddress } from 'utils/addressHelpers'
import truncateWalletAddress from 'utils/truncateWalletAddress'
import { MasterGardenerPool } from '../../hooks/useFetchMasterGardenerPools'
import useUpdateFarm from '../../hooks/useUpdateFarm'
import EditPoolForm from './EditPoolForm'

const TableRow = styled(Flex)`
  border-bottom: 1px solid ${({ theme }) => theme.colors.cardBorder};
  padding: 12px 0;
  align-items: center;
`

const TotalsRow = styled(TableRow)`
  background-color: ${({ theme }) => theme.colors.background};
`

const CellPid = styled(Box)`
  width: 40px;
  flex-shrink: 0;
  font-family: monospace;
`

const CellLp = styled(Box)`
  flex: 1;
  min-width: 0;
  padding-right: 8px;
`

const CellNumber = styled(Box)`
  width: 90px;
  flex-shrink: 0;
  text-align: right;
`

const CellAction = styled(Box)`
  width: 130px;
  flex-shrink: 0;
  text-align: right;
`

const HeaderText: React.FC<React.PropsWithChildren> = ({ children }) => (
  <Text fontSize="12px" bold color="textSubtle">
    {children}
  </Text>
)

const getShare = (allocPoint: string, totalAllocPoint: string): string => {
  const total = new BigNumber(totalAllocPoint)
  return total.isGreaterThan(0) ? `${new BigNumber(allocPoint).times(100).div(total).toFixed(2)}%` : '—'
}

interface PoolListProps {
  pools: MasterGardenerPool[]
  totalAllocPoint: string
  isLoading: boolean
  /** A pool has been changed on chain. */
  onSaved: () => void
}

/** The pools of the contract with their share of the rewards. One of them at a time opens for editing. */
const PoolList: React.FC<PoolListProps> = ({ pools, totalAllocPoint, isLoading, onSaved }) => {
  const { t } = useTranslation()
  const { onUpdate, isPending } = useUpdateFarm()
  const [editingPid, setEditingPid] = useState<number | null>(null)

  const renderPool = (pool: MasterGardenerPool) => {
    const config = farmsConfig.find(({ pid }) => pid === pool.pid)
    const label = config ? config.lpSymbol : t('Unknown pool (#%pid%)', { pid: pool.pid })
    const address = truncateWalletAddress(config ? getAddress(config.lpAddresses) : pool.lpToken, 6)

    if (editingPid === pool.pid) {
      return (
        <EditPoolForm
          key={pool.pid}
          pool={pool}
          label={label}
          address={address}
          onUpdate={onUpdate}
          isPending={isPending}
          onSaved={() => {
            setEditingPid(null)
            onSaved()
          }}
          onCancel={() => setEditingPid(null)}
        />
      )
    }

    return (
      <TableRow key={pool.pid}>
        <CellPid>
          <Text>#{pool.pid}</Text>
        </CellPid>
        <CellLp>
          <Text bold>{label}</Text>
          <Text fontSize="12px" color="textSubtle">
            {address}
          </Text>
        </CellLp>
        <CellNumber>
          <Text>{pool.allocPoint}</Text>
        </CellNumber>
        <CellNumber>
          <Text>{(pool.depositFeeBP / 100).toFixed(2)}%</Text>
        </CellNumber>
        <CellNumber>
          <Text>{getShare(pool.allocPoint, totalAllocPoint)}</Text>
        </CellNumber>
        <CellAction>
          <Button scale="sm" variant="secondary" disabled={isPending} onClick={() => setEditingPid(pool.pid)}>
            {t('Edit')}
          </Button>
        </CellAction>
      </TableRow>
    )
  }

  const renderPools = () => {
    if (isLoading || pools.length === 0) {
      return (
        <Flex justifyContent="center" my="24px">
          <Text color={isLoading ? 'text' : 'textSubtle'}>{isLoading ? t('Loading pools…') : t('No pools yet')}</Text>
        </Flex>
      )
    }
    return pools.map(renderPool)
  }

  return (
    <>
      <TableRow>
        <CellPid>
          <HeaderText>PID</HeaderText>
        </CellPid>
        <CellLp>
          <HeaderText>{t('LP Token')}</HeaderText>
        </CellLp>
        <CellNumber>
          <HeaderText>{t('Alloc points')}</HeaderText>
        </CellNumber>
        <CellNumber>
          <HeaderText>{t('Deposit Fee')}</HeaderText>
        </CellNumber>
        <CellNumber>
          <HeaderText>{t('Share')}</HeaderText>
        </CellNumber>
        <CellAction />
      </TableRow>
      <TotalsRow>
        <CellPid>
          <Text fontSize="12px" bold>
            Σ
          </Text>
        </CellPid>
        <CellLp>
          <Text fontSize="12px" bold>
            {t('Total')}
          </Text>
        </CellLp>
        <CellNumber>
          <Text bold>{totalAllocPoint}</Text>
        </CellNumber>
        <CellNumber />
        <CellNumber>
          <Text bold>100%</Text>
        </CellNumber>
        <CellAction />
      </TotalsRow>
      {renderPools()}
    </>
  )
}

export default PoolList
