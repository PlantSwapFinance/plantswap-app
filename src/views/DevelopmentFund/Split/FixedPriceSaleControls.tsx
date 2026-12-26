import React from 'react'
import { parseUnits, ZeroAddress } from 'ethers'
import { useTranslation } from 'contexts/Localization'
import { DEFAULT_GAS_LIMIT } from 'config'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import { getFixedPriceSaleAddress } from 'utils/addressHelpers'
import { getBep20Contract, getFixedPriceSaleContract } from 'utils/contractHelpers'
import { CallButton, ControlRow, InputSetting, SectionTitle } from './AdminUi'
import AmountSetting from './AmountSetting'
import { formatDate, formatToken, sameAddress, shortAddress, validateAddress, validateAmount } from './format'
import OwnerCard, { OwnerCardPlaceholder } from './OwnerCard'
import SalePayees from './SalePayees'
import SalePaymentTokens from './SalePaymentTokens'
import SaleWindowRow from './SaleWindowRow'
import useOwnerCalls, { OwnerControls } from './useOwnerCalls'
import useSaleAdminData, { SaleAdminData } from './useSaleAdminData'

interface SectionProps {
  controls: OwnerControls
  data: SaleAdminData
}

const StatusSection: React.FC<SectionProps> = ({ controls, data }) => {
  const { t } = useTranslation()
  return (
    <>
      <SectionTitle>{t('Status')}</SectionTitle>
      <ControlRow
        label={t('Sale')}
        current={`${data.paused ? t('Paused') : t('Running')} · ${data.saleOpen ? t('Open to buyers') : t('Closed to buyers')}`}
        hint={t(
          'Paused stops every purchase. The sale is also closed outside its window or when nothing is left to sell.',
        )}
      >
        {data.paused ? (
          <CallButton
            controls={controls}
            callKey="unpause"
            onClick={() => controls.call('unpause', 'Resume the fixed price sale', 'unpause', [])}
          >
            {t('Unpause')}
          </CallButton>
        ) : (
          <CallButton
            controls={controls}
            callKey="pause"
            variant="danger"
            onClick={() => controls.call('pause', 'Pause the fixed price sale', 'pause', [])}
          >
            {t('Pause')}
          </CallButton>
        )}
      </ControlRow>
      <ControlRow
        label={t('Stock')}
        current={`${formatToken(data.tokensRemaining)} PLANT ${t('left')} · ${formatToken(data.totalSold)} PLANT ${t('sold')}`}
        hint={t('The sale sells the PLANT it holds. The Development Fund tab can send it PLANT.')}
      />
    </>
  )
}

const PriceSection: React.FC<SectionProps> = ({ controls, data }) => {
  const { t } = useTranslation()
  const nextIncrease = data.lastPriceIncrease === 0n ? 0n : data.lastPriceIncrease + data.priceIncreaseCooldown
  const maxIncrease =
    data.maxPriceIncreaseBps === 0n
      ? t('No limit on increases.')
      : t('Each increase is at most %bps%%.', { bps: Number(data.maxPriceIncreaseBps) / 100 })

  return (
    <>
      <SectionTitle>{t('Price')}</SectionTitle>
      <AmountSetting
        controls={controls}
        method="setPrice"
        summary={(value) => `Set the sale price to ${value}$`}
        label={t('Price per PLANT (USD)')}
        current={`${formatToken(data.price)}$`}
        hint={`${maxIncrease} ${t('Next increase allowed')}: ${nextIncrease === 0n ? t('now') : formatDate(nextIncrease)}. ${t('Decreases are never delayed.')}`}
        placeholder="0.0084"
        buttonLabel={t('Set price')}
      />
      <AmountSetting
        controls={controls}
        method="setMinPrice"
        summary={(value) => `Set the minimum sale price to ${value}$`}
        label={t('Minimum price (USD)')}
        current={data.minPrice === 0n ? t('None') : `${formatToken(data.minPrice)}$`}
        hint={t('A floor under the price. It cannot be above the current price. 0 removes it.')}
        buttonLabel={t('Set minimum')}
      />
    </>
  )
}

const LimitsSection: React.FC<SectionProps> = ({ controls, data }) => {
  const { t } = useTranslation()
  const limitText = (amount: bigint) => (amount === 0n ? t('No limit') : `${formatToken(amount)} PLANT`)

  return (
    <>
      <SectionTitle>{t('Limits')}</SectionTitle>
      <AmountSetting
        controls={controls}
        method="setMaxPerPurchase"
        summary={(value) => `Set max per purchase to ${value} PLANT`}
        label={t('Max per purchase')}
        current={limitText(data.maxPerPurchase)}
        hint={t('PLANT per buy. 0 = no limit.')}
        buttonLabel={t('Set')}
      />
      <AmountSetting
        controls={controls}
        method="setMaxPerWallet"
        summary={(value) => `Set max per wallet to ${value} PLANT`}
        label={t('Max per wallet')}
        current={limitText(data.maxPerWallet)}
        hint={t('PLANT per address over the whole sale. 0 = no limit.')}
        buttonLabel={t('Set')}
      />
      <AmountSetting
        controls={controls}
        method="setSaleCap"
        summary={(value) => `Set the sale cap to ${value} PLANT`}
        label={t('Sale cap')}
        current={limitText(data.saleCap)}
        hint={t('PLANT sold over the life of the sale. 0 = no cap. A cap at or below what was sold ends the sale.')}
        buttonLabel={t('Set')}
      />
      <SaleWindowRow
        key={`${data.startTime}-${data.endTime}`}
        controls={controls}
        startTime={data.startTime}
        endTime={data.endTime}
      />
    </>
  )
}

/** The "address, amount" typed to rescue a token. */
const parseRescue = (value: string) => {
  const [address = '', amount = ''] = value.split(',').map((part) => part.trim())
  return { address, amount }
}

const validateRescue = (value: string) => {
  const { address, amount } = parseRescue(value)
  return validateAddress(address) ?? (amount ? validateAmount(amount) : 'Add the amount')
}

const WithdrawSection: React.FC<SectionProps> = ({ controls, data }) => {
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()

  return (
    <>
      <SectionTitle>{t('Withdraw')}</SectionTitle>
      <AmountSetting
        controls={controls}
        method="withdrawUnsold"
        summary={(value) => `Withdraw ${value} unsold PLANT`}
        args={(amount) => [account, amount]}
        label={t('Withdraw unsold PLANT')}
        current={`${formatToken(data.tokensRemaining)} PLANT ${t('in the contract')}`}
        hint={t('Sent to the connected owner wallet.')}
        placeholder={t('Amount')}
        buttonLabel={t('Withdraw')}
      />
      <InputSetting
        controls={controls}
        callKey="rescue"
        label={t('Rescue a token sent by mistake')}
        hint={t('Any token but PLANT, sent to the connected owner wallet. Enter "token address, amount".')}
        placeholder="0x…, 12.5"
        buttonLabel={t('Rescue')}
        validate={validateRescue}
        onSubmit={(value) => {
          const { address, amount } = parseRescue(value)
          return controls.call('rescue', `Rescue ${amount} of ${shortAddress(address)}`, 'rescueTokens', async () => {
            const decimals = Number(await getBep20Contract(address).decimals())
            return [address, account, parseUnits(amount, decimals)]
          })
        }}
      />
    </>
  )
}

const OwnershipSection: React.FC<SectionProps & { isPendingOwner: boolean }> = ({ controls, data, isPendingOwner }) => {
  const { t } = useTranslation()
  const label = t('Transfer ownership')
  const current =
    data.pendingOwner === ZeroAddress ? undefined : `${t('Waiting for')} ${data.pendingOwner} ${t('to accept')}`
  const hint = t('Two steps: the new owner must accept from their wallet. Until then this wallet stays the owner.')

  return (
    <>
      <SectionTitle>{t('Ownership')}</SectionTitle>
      {isPendingOwner ? (
        <ControlRow label={label} current={current} hint={hint}>
          <CallButton
            // The one call the current owner does not make.
            controls={{ pending: controls.pending, disabled: controls.pending !== null }}
            callKey="accept"
            onClick={() => controls.call('accept', 'Accept the sale ownership', 'acceptOwnership', [])}
          >
            {t('Accept ownership')}
          </CallButton>
        </ControlRow>
      ) : (
        <InputSetting
          controls={controls}
          callKey="transfer"
          label={label}
          current={current}
          hint={hint}
          placeholder="0x…"
          buttonLabel={t('Propose')}
          validate={validateAddress}
          onSubmit={(value) =>
            controls.call('transfer', `Propose ${shortAddress(value)} as the sale owner`, 'transferOwnership', [value])
          }
        />
      )}
    </>
  )
}

/** Every setting the owner of the fixed price sale can change, with the current value read from the contract. */
const FixedPriceSaleControls: React.FC = () => {
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()
  const { data, failed, reload } = useSaleAdminData()
  const { call, pending } = useOwnerCalls(getFixedPriceSaleContract, reload, { fallbackGasLimit: DEFAULT_GAS_LIMIT })

  if (failed || !data) {
    return (
      <OwnerCardPlaceholder
        error={failed ? t('Could not read the fixed price sale contract.') : null}
        onRetry={reload}
      />
    )
  }

  const isOwner = sameAddress(account, data.owner)
  const isPendingOwner = sameAddress(account, data.pendingOwner)
  const controls: OwnerControls = { call, pending, disabled: !isOwner || pending !== null }

  return (
    <OwnerCard
      title={t('Fixed price sale')}
      address={getFixedPriceSaleAddress()}
      owner={data.owner}
      canManage={isOwner || isPendingOwner}
    >
      <StatusSection controls={controls} data={data} />
      <PriceSection controls={controls} data={data} />
      <LimitsSection controls={controls} data={data} />
      <SectionTitle>{t('Payment stablecoins')}</SectionTitle>
      <SalePaymentTokens controls={controls} tokens={data.paymentTokens} defaultToken={data.defaultPaymentToken} />
      <SectionTitle>{t('Payees')}</SectionTitle>
      <SalePayees
        key={data.payees.map((payee) => `${payee.account}:${payee.bps}`).join()}
        controls={controls}
        current={data.payees}
      />
      <WithdrawSection controls={controls} data={data} />
      <OwnershipSection controls={controls} data={data} isPendingOwner={isPendingOwner} />
    </OwnerCard>
  )
}

export default FixedPriceSaleControls
