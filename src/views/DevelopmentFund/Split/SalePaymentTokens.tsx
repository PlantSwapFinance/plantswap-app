import React from 'react'
import { useTranslation } from 'contexts/Localization'
import { CallButton, ControlRow, InputSetting } from './AdminUi'
import { sameAddress, shortAddress, validateAddress } from './format'
import type { OwnerControls } from './useOwnerCalls'
import type { SalePaymentToken } from './useSaleAdminData'

/** The stablecoins buyers can pay with. */
const SalePaymentTokens: React.FC<{
  controls: OwnerControls
  tokens: SalePaymentToken[]
  defaultToken: string
}> = ({ controls, tokens, defaultToken }) => {
  const { t } = useTranslation()
  const { call } = controls

  return (
    <>
      {tokens.map(({ address, symbol, enabled }) => {
        const isDefault = sameAddress(address, defaultToken)
        return (
          <ControlRow
            key={address}
            label={`${symbol}${isDefault ? ` (${t('default')})` : ''}`}
            current={`${enabled ? t('Accepted') : t('Not accepted')} · ${shortAddress(address)}`}
          >
            <CallButton
              controls={controls}
              callKey={`enable-${address}`}
              variant="secondary"
              disabled={isDefault && enabled}
              onClick={() =>
                call(
                  `enable-${address}`,
                  `${enabled ? 'Stop accepting' : 'Accept'} ${symbol}`,
                  'setPaymentTokenEnabled',
                  [address, !enabled],
                )
              }
            >
              {enabled ? t('Disable') : t('Enable')}
            </CallButton>
            {!isDefault && (
              <CallButton
                controls={controls}
                callKey={`default-${address}`}
                variant="secondary"
                disabled={!enabled}
                onClick={() =>
                  call(`default-${address}`, `Make ${symbol} the default`, 'setDefaultPaymentToken', [address])
                }
              >
                {t('Make default')}
              </CallButton>
            )}
          </ControlRow>
        )
      })}
      <InputSetting
        controls={controls}
        callKey="addToken"
        label={t('Add a stablecoin')}
        hint={t('Only a USD stablecoin worth 1$, without transfer fees.')}
        placeholder="0x…"
        buttonLabel={t('Add')}
        validate={validateAddress}
        onSubmit={(value) => call('addToken', `Accept ${shortAddress(value)} as payment`, 'addPaymentToken', [value])}
      />
    </>
  )
}

export default SalePaymentTokens
