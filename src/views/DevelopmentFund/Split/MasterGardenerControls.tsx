import React, { useState } from 'react'
import { parseUnits } from 'ethers'
import { Flex, Input, Text } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import { getMasterGardenerAddress } from 'utils/addressHelpers'
import { getMasterchefContract } from 'utils/contractHelpers'
import { CallButton, ControlRow, SectionTitle } from './AdminUi'
import { formatToken, sameAddress, shortAddress, validateAmount } from './format'
import MasterGardenerPools from './MasterGardenerPools'
import OwnerCard, { OwnerCardPlaceholder } from './OwnerCard'
import useMasterGardenerData, { MasterGardenerData } from './useMasterGardenerData'
import useOwnerCalls, { OwnerControls } from './useOwnerCalls'

/** The PLANT minted per block, with what a new rate would amount to per day. */
const EmissionRateRow: React.FC<{ controls: OwnerControls; data: MasterGardenerData }> = ({ controls, data }) => {
  const { t } = useTranslation()
  const { plantPerBlock, blocksPerDay } = data
  const [newRate, setNewRate] = useState('')
  const error = newRate ? validateAmount(newRate) : null
  const newRateRaw = newRate && !error ? parseUnits(newRate, 18) : null

  const formatDay = (perBlock: bigint) =>
    ((Number(perBlock) / 1e18) * blocksPerDay).toLocaleString(undefined, { maximumFractionDigits: 0 })

  const formatChange = (rate: bigint) => {
    if (plantPerBlock === 0n) return '—'
    const percent = (Number(rate) / Number(plantPerBlock) - 1) * 100
    return `${rate >= plantPerBlock ? '+' : ''}${percent.toFixed(1)}%`
  }

  const handleUpdate = async () => {
    const summary = `Set the emission rate to ${newRate} PLANT per block`
    if (await controls.call('rate', summary, 'updateEmissionRate', [newRateRaw])) setNewRate('')
  }

  return (
    <ControlRow
      label={t('PLANT per block')}
      current={`${formatToken(plantPerBlock)} PLANT ≈ ${formatDay(plantPerBlock)} PLANT ${t('per day')}`}
      hint={t(
        'Pending rewards are settled at the old rate first: the change runs a mass update of every pool. About %blocks% blocks per day, measured on chain.',
        { blocks: Math.round(blocksPerDay).toLocaleString() },
      )}
    >
      <Flex flexDirection="column" style={{ gap: '4px' }}>
        <Flex style={{ gap: '8px' }}>
          <Input
            scale="sm"
            value={newRate}
            placeholder="0.02"
            aria-label={t('PLANT per block')}
            isWarning={Boolean(error)}
            onChange={(e) => setNewRate(e.target.value.trim())}
          />
          <CallButton controls={controls} callKey="rate" disabled={newRateRaw === null} onClick={handleUpdate}>
            {t('Update rate')}
          </CallButton>
        </Flex>
        {newRateRaw !== null && (
          <Text color="textSubtle" small>
            ≈ {formatDay(newRateRaw)} PLANT {t('per day')} ({formatChange(newRateRaw)})
          </Text>
        )}
        {error && (
          <Text color="failure" small>
            {t(error)}
          </Text>
        )}
      </Flex>
    </ControlRow>
  )
}

/** The MasterGardener settings its owner controls: the PLANT emission rate and each pool's share and deposit fee. */
const MasterGardenerControls: React.FC = () => {
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()
  const { data, failed, reload } = useMasterGardenerData()
  const { call, pending } = useOwnerCalls(getMasterchefContract, reload)

  if (failed || !data) {
    return (
      <OwnerCardPlaceholder error={failed ? t('Could not read the MasterGardener contract.') : null} onRetry={reload} />
    )
  }

  const isOwner = sameAddress(account, data.owner)
  const controls: OwnerControls = { call, pending, disabled: !isOwner || pending !== null }

  return (
    <OwnerCard title={t('MasterGardener')} address={getMasterGardenerAddress()} owner={data.owner} canManage={isOwner}>
      <SectionTitle>{t('Emissions')}</SectionTitle>
      <EmissionRateRow controls={controls} data={data} />
      <ControlRow
        label={t('Update every pool')}
        hint={t('Brings every pool up to the current block. Anyone can call it.')}
      >
        <CallButton
          controls={{ pending, disabled: !account || pending !== null }}
          callKey="massUpdate"
          variant="secondary"
          onClick={() => call('massUpdate', 'Update every MasterGardener pool', 'massUpdatePools', [])}
        >
          {t('Mass update pools')}
        </CallButton>
      </ControlRow>
      <ControlRow
        label={t('Dev and fee addresses')}
        current={`${t('Dev')}: ${shortAddress(data.devaddr)} · ${t('Fees')}: ${shortAddress(data.feeAddress)}`}
        hint={t('Only the current dev address and fee address can change these, not the owner.')}
      />
      <SectionTitle>{t('Pools')}</SectionTitle>
      <MasterGardenerPools controls={controls} data={data} />
    </OwnerCard>
  )
}

export default MasterGardenerControls
