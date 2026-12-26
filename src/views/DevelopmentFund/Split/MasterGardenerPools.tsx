import React, { useState } from 'react'
import { Flex, Input, LinkExternal, Text } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import { getBscScanLink, isAddress } from 'utils'
import FundTable from '../components/FundTable'
import { CallButton, ControlRow } from './AdminUi'
import { isPoolSetting, shortAddress } from './format'
import type { MasterGardenerData, Pool } from './useMasterGardenerData'
import type { OwnerControls } from './useOwnerCalls'

/** set() and add() with a mass update are heavy with 30+ pools: give estimation failures room. */
const POOL_GAS = { fallbackGasLimit: 3000000 }

const NO_EDIT = { allocPoint: '', depositFeeBP: '' }

/** The inputs that change a pool. A field left empty keeps its value. */
const PoolEditor: React.FC<{ controls: OwnerControls; pool: Pool }> = ({ controls, pool }) => {
  const { t } = useTranslation()
  const [edit, setEdit] = useState(NO_EDIT)
  const allocPoint = edit.allocPoint || pool.allocPoint.toString()
  const depositFeeBP = edit.depositFeeBP || String(pool.depositFeeBP)
  const callKey = `set-${pool.pid}`

  const handleSave = async () => {
    const summary = `Set pool ${pool.pid} (${pool.symbol}) to ${allocPoint} points, ${depositFeeBP} bps fee`
    if (await controls.call(callKey, summary, 'set', [pool.pid, allocPoint, depositFeeBP, true], POOL_GAS)) {
      setEdit(NO_EDIT)
    }
  }

  return (
    <Flex style={{ gap: '4px' }}>
      <Input
        scale="sm"
        value={edit.allocPoint}
        placeholder={pool.allocPoint.toString()}
        aria-label={`${pool.symbol}: ${t('Alloc points')}`}
        style={{ width: '80px' }}
        onChange={(e) => setEdit({ ...edit, allocPoint: e.target.value.trim() })}
      />
      <Input
        scale="sm"
        value={edit.depositFeeBP}
        placeholder={String(pool.depositFeeBP)}
        aria-label={`${pool.symbol}: ${t('Fee bps')}`}
        style={{ width: '70px' }}
        onChange={(e) => setEdit({ ...edit, depositFeeBP: e.target.value.trim() })}
      />
      <CallButton
        controls={controls}
        callKey={callKey}
        disabled={!(edit.allocPoint || edit.depositFeeBP) || !isPoolSetting(allocPoint, depositFeeBP)}
        onClick={handleSave}
      >
        {t('Save')}
      </CallButton>
    </Flex>
  )
}

const NO_POOL = { lpToken: '', ...NO_EDIT }

const AddPoolRow: React.FC<{ controls: OwnerControls }> = ({ controls }) => {
  const { t } = useTranslation()
  const [pool, setPool] = useState(NO_POOL)
  const { lpToken, allocPoint, depositFeeBP } = pool
  const setField = (field: keyof typeof pool) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setPool({ ...pool, [field]: e.target.value.trim() })

  const handleAdd = async () => {
    const summary = `Add pool ${shortAddress(lpToken)} with ${allocPoint} points`
    if (await controls.call('add', summary, 'add', [allocPoint, lpToken, depositFeeBP, true], POOL_GAS)) {
      setPool(NO_POOL)
    }
  }

  return (
    <ControlRow
      label={t('Add a pool')}
      hint={t('LP or token address, allocation points, deposit fee in bps (100 = 1%). A token can only be added once.')}
    >
      <Input
        scale="sm"
        value={lpToken}
        placeholder="0x…"
        aria-label={t('Pool')}
        onChange={setField('lpToken')}
        style={{ maxWidth: '260px' }}
      />
      <Input
        scale="sm"
        value={allocPoint}
        placeholder={t('Alloc points')}
        aria-label={t('Alloc points')}
        onChange={setField('allocPoint')}
        style={{ maxWidth: '110px' }}
      />
      <Input
        scale="sm"
        value={depositFeeBP}
        placeholder={t('Fee bps')}
        aria-label={t('Fee bps')}
        onChange={setField('depositFeeBP')}
        style={{ maxWidth: '90px' }}
      />
      <CallButton
        controls={controls}
        callKey="add"
        disabled={!isAddress(lpToken) || !isPoolSetting(allocPoint, depositFeeBP)}
        onClick={handleAdd}
      >
        {t('Add pool')}
      </CallButton>
    </ControlRow>
  )
}

/** Every pool's share of the emissions and deposit fee, and the inputs that change them or add a pool. */
const MasterGardenerPools: React.FC<{ controls: OwnerControls; data: MasterGardenerData }> = ({ controls, data }) => {
  const { t } = useTranslation()
  const plantPerDay = (Number(data.plantPerBlock) / 1e18) * data.blocksPerDay

  return (
    <>
      <Text color="textSubtle" small mb="8px">
        {t('Total allocation points')}: {data.totalAllocPoint.toString()}.{' '}
        {t('Changes run a mass update first, so rewards earned so far keep the old shares.')}
      </Text>
      <FundTable label={t('Pools')}>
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
            return (
              <tr key={pool.pid}>
                <td>{pool.pid}</td>
                <td>
                  <LinkExternal href={getBscScanLink(pool.lpToken, 'token')}>{pool.symbol}</LinkExternal>
                </td>
                <td>{pool.allocPoint.toString()}</td>
                <td>{(share * 100).toFixed(2)}%</td>
                <td>{(plantPerDay * share).toLocaleString(undefined, { maximumFractionDigits: 0 })}</td>
                <td>{(pool.depositFeeBP / 100).toFixed(2)}%</td>
                <td>
                  <PoolEditor controls={controls} pool={pool} />
                </td>
              </tr>
            )
          })}
        </tbody>
      </FundTable>
      <AddPoolRow controls={controls} />
    </>
  )
}

export default MasterGardenerPools
