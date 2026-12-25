import React, { useCallback } from 'react'
import type { Currency, CurrencyAmount } from '@pancakeswap/sdk'
import { Box, Button, Flex, InjectedModalProps, Text } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import TransactionConfirmationModal, {
  ConfirmationModalContent,
  TransactionErrorContent,
} from 'components/TransactionConfirmationModal'
import { CurrencyLogo } from 'components/Logo'
import DonationRecipient from './DonationRecipient'

interface ConfirmDonationModalProps {
  amount?: CurrencyAmount<Currency>
  attemptingTxn: boolean
  txHash?: string
  errorMessage?: string
  onConfirm: () => void
}

const ConfirmDonationModal: React.FC<InjectedModalProps & ConfirmDonationModalProps> = ({
  amount,
  attemptingTxn,
  txHash,
  errorMessage,
  onConfirm,
  onDismiss,
}) => {
  const { t } = useTranslation()
  const symbol = amount?.currency.symbol ?? ''

  const topContent = useCallback(
    () =>
      amount ? (
        <>
          <Text color="textSubtle" mb="8px">
            {t('You donate')}
          </Text>
          <Flex alignItems="center" mb="24px">
            <CurrencyLogo currency={amount.currency} size="24px" style={{ marginRight: '12px' }} />
            <Text fontSize="24px" style={{ wordBreak: 'break-all' }}>
              {amount.toExact()} {symbol}
            </Text>
          </Flex>
          <DonationRecipient isNative={amount.currency.isNative} />
        </>
      ) : null,
    [amount, symbol, t],
  )

  const bottomContent = useCallback(
    () => (
      <Box mt="24px">
        <Text small color="textSubtle" mb="16px">
          {t('A donation is final: it cannot be cancelled or refunded once it is sent.')}
        </Text>
        <Button width="100%" onClick={onConfirm} disabled={!amount} id="confirm-donation">
          {t('Confirm Donation')}
        </Button>
      </Box>
    ),
    [amount, onConfirm, t],
  )

  const content = useCallback(
    () =>
      errorMessage ? (
        <TransactionErrorContent onDismiss={onDismiss} message={errorMessage} />
      ) : (
        <ConfirmationModalContent topContent={topContent} bottomContent={bottomContent} />
      ),
    [bottomContent, errorMessage, onDismiss, topContent],
  )

  return (
    <TransactionConfirmationModal
      title={t('Confirm Donation')}
      onDismiss={onDismiss}
      attemptingTxn={attemptingTxn}
      hash={txHash}
      content={content}
      pendingText={t('Donating %amount% %symbol%', { amount: amount?.toSignificant(6) ?? '', symbol })}
    />
  )
}

export default ConfirmDonationModal
