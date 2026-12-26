import React, { useState } from 'react'
import { Button, Flex, Input, Text } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import { isAddress } from 'utils'
import { CallButton } from './AdminUi'
import { isWholeNumber } from './format'
import type { OwnerControls } from './useOwnerCalls'
import type { SaleAdminData } from './useSaleAdminData'

/** Who is paid by the sale. Give it a `key` with the payees, so it restarts from the ones on chain. */
const SalePayees: React.FC<{ controls: OwnerControls; current: SaleAdminData['payees'] }> = ({ controls, current }) => {
  const { t } = useTranslation()
  const [payees, setPayees] = useState(() => current.map(({ account, bps }) => ({ account, bps: String(bps) })))

  const update = (index: number, change: Partial<(typeof payees)[number]>) =>
    setPayees((prev) => prev.map((payee, i) => (i === index ? { ...payee, ...change } : payee)))

  const total = payees.reduce((sum, payee) => sum + (Number(payee.bps) || 0), 0)
  const isValid =
    total === 10000 &&
    payees.every((payee) => isAddress(payee.account) && isWholeNumber(payee.bps) && Number(payee.bps) > 0)

  return (
    <>
      <Text color="textSubtle" small>
        {t('Where each payment goes, in basis points (10000 = 100%). The first payee gets the rounding remainder.')}
      </Text>
      {payees.map((payee, i) => (
        <Flex key={i} style={{ gap: '8px' }} mt="8px">
          <Input
            scale="sm"
            value={payee.account}
            placeholder="0x…"
            isWarning={!isAddress(payee.account)}
            onChange={(e) => update(i, { account: e.target.value.trim() })}
          />
          <Input
            scale="sm"
            value={payee.bps}
            placeholder="bps"
            style={{ maxWidth: '100px' }}
            onChange={(e) => update(i, { bps: e.target.value.trim() })}
          />
          <Button
            scale="sm"
            variant="text"
            aria-label={t('Remove')}
            onClick={() => setPayees((prev) => prev.filter((_, j) => j !== i))}
          >
            ✕
          </Button>
        </Flex>
      ))}
      <Flex mt="8px" style={{ gap: '8px' }} alignItems="center" flexWrap="wrap">
        <Button scale="sm" variant="secondary" onClick={() => setPayees((prev) => [...prev, { account: '', bps: '' }])}>
          {t('Add payee')}
        </Button>
        <Text color={total === 10000 ? 'textSubtle' : 'failure'}>
          {t('Total')}: {total} / 10000
        </Text>
        <CallButton
          controls={controls}
          callKey="payees"
          disabled={!isValid}
          onClick={() =>
            controls.call('payees', 'Update the sale payees', 'setPayees', [
              payees.map(({ account, bps }) => ({ account, bps: Number(bps) })),
            ])
          }
        >
          {t('Save payees')}
        </CallButton>
      </Flex>
    </>
  )
}

export default SalePayees
