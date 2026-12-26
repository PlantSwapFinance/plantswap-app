import React, { useState } from 'react'
import { Input } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import { CallButton, ControlRow } from './AdminUi'
import { formatDate, toDateInput, toTimestamp } from './format'
import type { OwnerControls } from './useOwnerCalls'

/** When the sale opens and closes. Give it a `key` with both times, so it restarts from the ones on chain. */
const SaleWindowRow: React.FC<{ controls: OwnerControls; startTime: bigint; endTime: bigint }> = ({
  controls,
  startTime,
  endTime,
}) => {
  const { t } = useTranslation()
  const [start, setStart] = useState(() => toDateInput(startTime))
  const [end, setEnd] = useState(() => toDateInput(endTime))

  return (
    <ControlRow
      label={t('Sale window')}
      current={`${formatDate(startTime)} → ${endTime === 0n ? t('no end') : formatDate(endTime)}`}
      hint={t('Leave the start empty to open now and the end empty for no end.')}
    >
      <Input
        type="datetime-local"
        scale="sm"
        value={start}
        aria-label={t('Start')}
        onChange={(e) => setStart(e.target.value)}
        style={{ maxWidth: '220px' }}
      />
      <Input
        type="datetime-local"
        scale="sm"
        value={end}
        aria-label={t('End')}
        onChange={(e) => setEnd(e.target.value)}
        style={{ maxWidth: '220px' }}
      />
      <CallButton
        controls={controls}
        callKey="window"
        disabled={Boolean(end) && toTimestamp(end) <= toTimestamp(start)}
        onClick={() =>
          controls.call('window', 'Set the sale window', 'setSaleWindow', [toTimestamp(start), toTimestamp(end)])
        }
      >
        {t('Save window')}
      </CallButton>
    </ControlRow>
  )
}

export default SaleWindowRow
