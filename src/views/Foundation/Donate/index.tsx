import { useCallback, useState } from 'react'
import type { Currency } from '@pancakeswap/sdk'
import { Box, Button, useModal } from '@plantswap/uikit'
import { AppBody, AppHeader } from 'components/App'
import ConnectWalletButton from 'components/ConnectWalletButton'
import CurrencyInputPanel from 'components/CurrencyInputPanel'
import { useTranslation } from 'contexts/Localization'
import { useCurrency } from 'hooks/Tokens'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import { tryParseAmount } from 'state/swap/hooks'
import { useCurrencyBalance } from 'state/wallet/hooks'
import { getPlantAddress } from 'utils/addressHelpers'
import { maxAmountSpend } from 'utils/maxAmountSpend'
import Page from '../../Page'
import ConfirmDonationModal from './ConfirmDonationModal'
import DonationRecipient from './DonationRecipient'
import useDonate from './useDonate'

export default function FoundationDonate() {
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()

  const plant = useCurrency(getPlantAddress())
  const [selectedCurrency, setSelectedCurrency] = useState<Currency>()
  const currency = selectedCurrency ?? plant ?? undefined

  const [typedValue, setTypedValue] = useState('')
  const amount = tryParseAmount(typedValue, currency)
  const balance = useCurrencyBalance(account, currency)
  const maxAmount = maxAmountSpend(balance)

  const clearAmount = useCallback(() => setTypedValue(''), [])
  const { donate, reset, attemptingTxn, txHash, errorMessage } = useDonate(amount, clearAmount)

  const [onPresentConfirmModal] = useModal(
    <ConfirmDonationModal
      amount={amount}
      attemptingTxn={attemptingTxn}
      txHash={txHash}
      errorMessage={errorMessage}
      onConfirm={donate}
    />,
    true,
    true,
    'confirmDonationModal',
  )

  const handleDonate = () => {
    reset()
    onPresentConfirmModal()
  }

  const getInputError = () => {
    if (!currency) return t('Select a token')
    if (!amount) return t('Enter an amount')
    // The balance is unknown until it loads: do not let a transfer through before that.
    if (!balance || amount.greaterThan(balance)) {
      return t('Insufficient %symbol% balance', { symbol: currency.symbol ?? '' })
    }
    return undefined
  }
  const inputError = getInputError()

  return (
    <Page hasSubNav={false}>
      <AppBody>
        <AppHeader
          headingAs="h1"
          title={t('Donate to the Development Fund')}
          subtitle={t('Send BNB or a token from your wallet to the PlantSwap Development Fund')}
        />
        <Box p="16px" id="donate-page">
          <CurrencyInputPanel
            label={t('Amount')}
            value={typedValue}
            showMaxButton={Boolean(maxAmount?.greaterThan(0) && !amount?.equalTo(maxAmount))}
            currency={currency}
            onUserInput={setTypedValue}
            onMax={() => maxAmount && setTypedValue(maxAmount.toExact())}
            onCurrencySelect={setSelectedCurrency}
            id="donate-currency-input"
          />
          <Box my="24px" px="8px">
            <DonationRecipient isNative={Boolean(currency?.isNative)} />
          </Box>
          {account ? (
            <Button
              width="100%"
              onClick={handleDonate}
              disabled={Boolean(inputError) || attemptingTxn}
              id="donate-button"
            >
              {inputError ?? t('Donate')}
            </Button>
          ) : (
            <ConnectWalletButton width="100%" />
          )}
        </Box>
      </AppBody>
    </Page>
  )
}
