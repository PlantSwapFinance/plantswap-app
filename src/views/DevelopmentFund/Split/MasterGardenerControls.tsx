import React, { useEffect, useState } from 'react'
import styled from 'styled-components'
import { parseUnits } from 'ethers'
import { Button, Card, CardBody, Flex, Heading, Input, LinkExternal, Message, Skeleton, Text } from '@plantswap/uikit'
import masterchefABI from 'config/abi/masterchef.json'
import farms from 'config/constants/farms'
import { useTranslation } from 'contexts/Localization'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import { getAddress, getMasterGardenerAddress } from 'utils/addressHelpers'
import { getMasterchefContract } from 'utils/contractHelpers'
import { callWithEstimateGas } from 'utils/calls/estimateGas'
import { multicallv2 } from 'utils/multicall'
import { simpleRpcProvider } from 'utils/providers'
import { getBscScanLink, isAddress } from 'utils'
import { ControlRow, formatToken, SectionTitle, shortAddress } from './AdminUi'
import useSendTx from './useSendTx'

const sameAddress = (a?: string, b?: string) => Boolean(a && b && a.toLowerCase() === b.toLowerCase())

/** Blocks sampled to measure the chain's block time. */
const BLOCK_SAMPLE = 10000
const SECONDS_PER_DAY = 86400
/** set() and add() with a mass update are heavy with 30+ pools: give estimation failures room. */
const POOL_GAS_LIMIT = 3000000

interface Pool {
  pid: number
  lpToken: string
  symbol: string
  allocPoint: bigint
  depositFeeBP: number
}

interface MasterGardenerData {
  owner: string
  devaddr: string
  feeAddress: string
  plantPerBlock: bigint
  totalAllocPoint: bigint
  pools: Pool[]
  blocksPerDay: number
}

const symbolByAddress = new Map(farms.map((farm) => [getAddress(farm.lpAddresses).toLowerCase(), farm.lpSymbol]))

const loadMasterGardener = async (): Promise<MasterGardenerData> => {
  const mg = getMasterchefContract(simpleRpcProvider)
  const [owner, devaddr, feeAddress, plantPerBlock, totalAllocPoint, poolLength, latest] = await Promise.all([
    mg.owner(),
    mg.devaddr(),
    mg.feeAddress(),
    mg.plantPerBlock(),
    mg.totalAllocPoint(),
    mg.poolLength(),
    simpleRpcProvider.getBlock('latest'),
  ])
  const [earlier, poolInfos] = await Promise.all([
    simpleRpcProvider.getBlock(latest.number - BLOCK_SAMPLE),
    multicallv2(
      masterchefABI,
      Array.from({ length: Number(poolLength) }, (_, pid) => ({
        address: getMasterGardenerAddress(),
        name: 'poolInfo',
        params: [pid],
      })),
    ),
  ])
  const secondsPerBlock = (latest.timestamp - earlier.timestamp) / BLOCK_SAMPLE
  return {
    owner,
    devaddr,
    feeAddress,
    plantPerBlock,
    totalAllocPoint,
    blocksPerDay: SECONDS_PER_DAY / secondsPerBlock,
    pools: poolInfos.map((info, pid) => ({
      pid,
      lpToken: info.lpToken,
      symbol: symbolByAddress.get(info.lpToken.toLowerCase()) ?? shortAddress(info.lpToken),
      allocPoint: BigInt(info.allocPoint.toString()),
      depositFeeBP: Number(info.depositFeeBP),
    })),
  }
}

const validatePlantPerBlock = (value: string) => {
  try {
    return parseUnits(value, 18) >= 0n ? null : 'Must be positive'
  } catch {
    return 'Not a number'
  }
}

const isWholeNumber = (value: string) => /^\d+$/.test(value)

/** The MasterGardener settings its owner controls: the PLANT emission rate and each pool's share and deposit fee. */
const MasterGardenerControls: React.FC = () => {
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()
  const [refreshKey, setRefreshKey] = useState(0)
  const [data, setData] = useState<MasterGardenerData | null>(null)
  const [error, setError] = useState(false)
  const [newRate, setNewRate] = useState('')
  const [edits, setEdits] = useState<Record<number, { allocPoint: string; depositFeeBP: string }>>({})
  const [newPool, setNewPool] = useState({ lpToken: '', allocPoint: '', depositFeeBP: '' })
  const { send, pending } = useSendTx()

  useEffect(() => {
    let cancelled = false
    loadMasterGardener()
      .then((result) => {
        if (!cancelled) {
          setData(result)
          setError(false)
        }
      })
      .catch((e) => {
        console.error('Failed to read the MasterGardener', e)
        if (!cancelled) setError(true)
      })
    return () => {
      cancelled = true
    }
  }, [refreshKey])

  if (error) {
    return (
      <Message variant="danger">
        <Text>{t('Could not read the MasterGardener contract.')}</Text>
      </Message>
    )
  }
  if (!data) return <Skeleton height="200px" />

  const isOwner = sameAddress(account, data.owner)
  const disabled = !isOwner || pending !== null
  const perDay = (perBlock: bigint) => (Number(perBlock) / 1e18) * data.blocksPerDay
  const formatDay = (perBlock: bigint) => perDay(perBlock).toLocaleString(undefined, { maximumFractionDigits: 0 })
  const rateError = newRate ? validatePlantPerBlock(newRate) : null
  const newRateRaw = newRate && !rateError ? parseUnits(newRate, 18) : null

  const call = (key: string, summary: string, method: string, args: unknown[], fallbackGasLimit?: number) =>
    send(key, summary, (signer) =>
      callWithEstimateGas(getMasterchefContract(signer), method, args, { fallbackGasLimit }),
    ).then((ok) => {
      setRefreshKey((k) => k + 1)
      return ok
    })

  const newPoolValid =
    isAddress(newPool.lpToken) &&
    isWholeNumber(newPool.allocPoint) &&
    isWholeNumber(newPool.depositFeeBP) &&
    Number(newPool.depositFeeBP) <= 10000

  return (
    <Card mb="24px">
      <CardBody>
        <Flex justifyContent="space-between" alignItems="center" flexWrap="wrap" style={{ gap: '8px' }}>
          <Heading scale="md">{t('MasterGardener')}</Heading>
          <LinkExternal href={getBscScanLink(getMasterGardenerAddress(), 'address')}>
            {shortAddress(getMasterGardenerAddress())}
          </LinkExternal>
        </Flex>
        <Text color="textSubtle" mb="8px">
          {t('Owner')}: {data.owner}
        </Text>
        {!isOwner && (
          <Message variant="warning" mb="8px">
            <Text>{t('Connect with the owner wallet to change these settings.')}</Text>
          </Message>
        )}

        <SectionTitle>{t('Emissions')}</SectionTitle>
        <ControlRow
          label={t('PLANT per block')}
          current={`${formatToken(data.plantPerBlock)} PLANT ≈ ${formatDay(data.plantPerBlock)} PLANT ${t('per day')}`}
          hint={t(
            'Pending rewards are settled at the old rate first: the change runs a mass update of every pool. About %blocks% blocks per day, measured on chain.',
            { blocks: Math.round(data.blocksPerDay).toLocaleString() },
          )}
        >
          <Flex flexDirection="column" style={{ gap: '4px' }}>
            <Flex style={{ gap: '8px' }}>
              <Input
                scale="sm"
                value={newRate}
                placeholder="0.02"
                isWarning={Boolean(rateError)}
                onChange={(e) => setNewRate(e.target.value.trim())}
              />
              <Button
                scale="sm"
                disabled={disabled || newRateRaw === null}
                isLoading={pending === 'rate'}
                onClick={() =>
                  call('rate', `Set the emission rate to ${newRate} PLANT per block`, 'updateEmissionRate', [
                    newRateRaw,
                  ]).then((ok) => ok && setNewRate(''))
                }
              >
                {t('Update rate')}
              </Button>
            </Flex>
            {newRateRaw !== null && (
              <Text color="textSubtle" small>
                ≈ {formatDay(newRateRaw)} PLANT {t('per day')} (
                {data.plantPerBlock === 0n
                  ? '—'
                  : `${newRateRaw >= data.plantPerBlock ? '+' : ''}${(
                      (Number(newRateRaw) / Number(data.plantPerBlock) - 1) *
                      100
                    ).toFixed(1)}%`}
                )
              </Text>
            )}
            {rateError && (
              <Text color="failure" small>
                {rateError}
              </Text>
            )}
          </Flex>
        </ControlRow>
        <ControlRow
          label={t('Update every pool')}
          hint={t('Brings every pool up to the current block. Anyone can call it.')}
        >
          <Button
            scale="sm"
            variant="secondary"
            disabled={!account || pending !== null}
            isLoading={pending === 'massUpdate'}
            onClick={() => call('massUpdate', 'Update every MasterGardener pool', 'massUpdatePools', [])}
          >
            {t('Mass update pools')}
          </Button>
        </ControlRow>
        <ControlRow
          label={t('Dev and fee addresses')}
          current={`${t('Dev')}: ${shortAddress(data.devaddr)} · ${t('Fees')}: ${shortAddress(data.feeAddress)}`}
          hint={t('Only the current dev address and fee address can change these, not the owner.')}
        />

        <SectionTitle>{t('Pools')}</SectionTitle>
        <Text color="textSubtle" small>
          {t('Total allocation points')}: {data.totalAllocPoint.toString()}.{' '}
          {t('Changes run a mass update first, so rewards earned so far keep the old shares.')}
        </Text>
        <TableWrapper>
          <Table>
            <thead>
              <tr>
                <th>PID</th>
                <th>{t('Pool')}</th>
                <th>{t('Alloc points')}</th>
                <th>{t('Share')}</th>
                <th>{t('PLANT / day')}</th>
                <th>{t('Deposit fee')}</th>
                <th>{t('New alloc / fee (bps)')}</th>
              </tr>
            </thead>
            <tbody>
              {data.pools.map((pool) => {
                const share = data.totalAllocPoint === 0n ? 0 : Number(pool.allocPoint) / Number(data.totalAllocPoint)
                const edit = edits[pool.pid] ?? { allocPoint: '', depositFeeBP: '' }
                const allocPoint = edit.allocPoint || pool.allocPoint.toString()
                const depositFeeBP = edit.depositFeeBP || String(pool.depositFeeBP)
                const changed = Boolean(edit.allocPoint || edit.depositFeeBP)
                const valid = isWholeNumber(allocPoint) && isWholeNumber(depositFeeBP) && Number(depositFeeBP) <= 10000
                const setEdit = (field: 'allocPoint' | 'depositFeeBP', value: string) =>
                  setEdits({ ...edits, [pool.pid]: { ...edit, [field]: value.trim() } })
                return (
                  <tr key={pool.pid}>
                    <td>{pool.pid}</td>
                    <td>
                      <LinkExternal href={getBscScanLink(pool.lpToken, 'token')}>{pool.symbol}</LinkExternal>
                    </td>
                    <td>{pool.allocPoint.toString()}</td>
                    <td>{(share * 100).toFixed(2)}%</td>
                    <td>
                      {(perDay(data.plantPerBlock) * share).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                    </td>
                    <td>{(pool.depositFeeBP / 100).toFixed(2)}%</td>
                    <td>
                      <Flex style={{ gap: '4px' }}>
                        <Input
                          scale="sm"
                          value={edit.allocPoint}
                          placeholder={pool.allocPoint.toString()}
                          style={{ width: '80px' }}
                          onChange={(e) => setEdit('allocPoint', e.target.value)}
                        />
                        <Input
                          scale="sm"
                          value={edit.depositFeeBP}
                          placeholder={String(pool.depositFeeBP)}
                          style={{ width: '70px' }}
                          onChange={(e) => setEdit('depositFeeBP', e.target.value)}
                        />
                        <Button
                          scale="sm"
                          disabled={disabled || !changed || !valid}
                          isLoading={pending === `set-${pool.pid}`}
                          onClick={() =>
                            call(
                              `set-${pool.pid}`,
                              `Set pool ${pool.pid} (${pool.symbol}) to ${allocPoint} points, ${depositFeeBP} bps fee`,
                              'set',
                              [pool.pid, allocPoint, depositFeeBP, true],
                              POOL_GAS_LIMIT,
                            ).then((ok) => ok && setEdits({ ...edits, [pool.pid]: undefined }))
                          }
                        >
                          {t('Save')}
                        </Button>
                      </Flex>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </Table>
        </TableWrapper>
        <ControlRow
          label={t('Add a pool')}
          hint={t(
            'LP or token address, allocation points, deposit fee in bps (100 = 1%). A token can only be added once.',
          )}
        >
          <Input
            scale="sm"
            value={newPool.lpToken}
            placeholder="0x…"
            onChange={(e) => setNewPool({ ...newPool, lpToken: e.target.value.trim() })}
            style={{ maxWidth: '260px' }}
          />
          <Input
            scale="sm"
            value={newPool.allocPoint}
            placeholder={t('Alloc points')}
            onChange={(e) => setNewPool({ ...newPool, allocPoint: e.target.value.trim() })}
            style={{ maxWidth: '110px' }}
          />
          <Input
            scale="sm"
            value={newPool.depositFeeBP}
            placeholder={t('Fee bps')}
            onChange={(e) => setNewPool({ ...newPool, depositFeeBP: e.target.value.trim() })}
            style={{ maxWidth: '90px' }}
          />
          <Button
            scale="sm"
            disabled={disabled || !newPoolValid}
            isLoading={pending === 'add'}
            onClick={() =>
              call(
                'add',
                `Add pool ${shortAddress(newPool.lpToken)} with ${newPool.allocPoint} points`,
                'add',
                [newPool.allocPoint, newPool.lpToken, newPool.depositFeeBP, true],
                POOL_GAS_LIMIT,
              ).then((ok) => ok && setNewPool({ lpToken: '', allocPoint: '', depositFeeBP: '' }))
            }
          >
            {t('Add pool')}
          </Button>
        </ControlRow>
      </CardBody>
    </Card>
  )
}

const TableWrapper = styled.div`
  overflow-x: auto;
  margin-top: 8px;
`

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  color: ${({ theme }) => theme.colors.text};

  th,
  td {
    padding: 6px 8px;
    text-align: left;
    white-space: nowrap;
    border-bottom: 1px solid ${({ theme }) => theme.colors.cardBorder};
  }

  th {
    color: ${({ theme }) => theme.colors.textSubtle};
    font-size: 12px;
    text-transform: uppercase;
  }
`

export default MasterGardenerControls
