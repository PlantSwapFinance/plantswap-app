import React, { useCallback, useState } from 'react'
import styled from 'styled-components'
import { useParams } from 'react-router-dom'
import { Button, ButtonMenu, ButtonMenuItem, Flex, PencilConfigIcon, Text } from '@plantswap/uikit'
import nfts from 'config/constants/nfts'
import { useTranslation } from 'contexts/Localization'
import { Field } from 'state/swap/actions'
import { useDerivedSwapInfo, useSwapActionHandlers, useSwapState } from 'state/swap/hooks'
import { AppBody, AppHeader } from 'components/App'
import CurrencyInputPanel from 'components/CurrencyInputPanel'
import NftInputPanel from 'components/NftInputPanel'
import { maxAmountSpend } from 'utils/maxAmountSpend'

/** What the NFT is exchanged for. Follows the order of the buttons. */
enum PaymentType {
  TOKEN,
  NFT,
}

const MARKET_FEE_IN_PLANT = 0.25

const StyledPage = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  padding: 16px;
  padding-bottom: 0;
  min-height: calc(100vh - 64px);
  background: ${({ theme }) => theme.colors.gradients.bubblegum};

  ${({ theme }) => theme.mediaQueries.sm} {
    padding: 24px;
    padding-bottom: 0;
  }

  ${({ theme }) => theme.mediaQueries.lg} {
    padding-top: 32px;
  }
`

const Wrapper = styled.div`
  position: relative;
  display: grid;
  gap: 24px;
  padding: 1rem;
`

export const FormRow = styled(Flex)`
  align-items: center;
  justify-content: space-between;
`

interface OfferFormProps {
  title: string
  /** Introduces the NFT named by the URL, if there is one. */
  nftLabel: string
  paymentLabel: string
  priceLabel: string
  amountLabel: string
  submitLabel: string
  /** Fields of one kind of offer, shown before the payment. */
  terms?: React.ReactNode
  /** Fields of one kind of offer, shown after the price. */
  options?: React.ReactNode
}

/**
 * The form behind the selling, buying, offer and auction pages of the market.
 * The market contract is not wired yet, so an offer cannot be submitted.
 */
const OfferForm: React.FC<OfferFormProps> = ({
  title,
  nftLabel,
  paymentLabel,
  priceLabel,
  amountLabel,
  submitLabel,
  terms,
  options,
}) => {
  const { t } = useTranslation()
  const { id = '' } = useParams<{ id: string }>()
  const [paymentType, setPaymentType] = useState(PaymentType.TOKEN)
  const [paymentTokenId, setPaymentTokenId] = useState('')
  const { independentField, typedValue } = useSwapState()
  const { currencyBalances, parsedAmount, currencies } = useDerivedSwapInfo()
  const { onCurrencySelection, onUserInput } = useSwapActionHandlers()

  const nft = nfts.find(({ variationId }) => variationId === parseInt(id, 10))
  // The amount is shared with the swap page, where it can have been typed in the other field.
  const amount = independentField === Field.INPUT ? typedValue : (parsedAmount?.toExact() ?? '')
  const maxAmount = maxAmountSpend(currencyBalances[Field.INPUT])

  const handleAmountInput = useCallback((value: string) => onUserInput(Field.INPUT, value), [onUserInput])

  const handleMaxAmount = () => {
    if (maxAmount) {
      onUserInput(Field.INPUT, maxAmount.toExact())
    }
  }

  return (
    <StyledPage>
      <AppBody>
        <AppHeader headingAs="h1" title={title} subtitle={t('Trade tokens and collectibles')} />
        <Wrapper id="swap-page">
          {nft && (
            <FormRow>
              <Text>{nftLabel}:</Text>
              <Text bold>{t('1x %nftName% NFT', { nftName: nft.name })}</Text>
            </FormRow>
          )}

          {terms}

          <div>
            <Text mb="8px">{paymentLabel}</Text>
            <ButtonMenu scale="sm" variant="subtle" onItemClick={setPaymentType} activeIndex={paymentType} fullWidth>
              <ButtonMenuItem>{t('Token')}</ButtonMenuItem>
              <ButtonMenuItem>{t('Nft')}</ButtonMenuItem>
            </ButtonMenu>
          </div>

          <div>
            <Text mb="8px">{priceLabel}:</Text>
            {paymentType === PaymentType.NFT ? (
              <NftInputPanel
                label={t('Token Id')}
                value={paymentTokenId}
                nft={paymentTokenId}
                onUserInput={setPaymentTokenId}
                onNftSelect={(tokenId) => setPaymentTokenId(tokenId.toString())}
                id="swap-nft-output"
              />
            ) : (
              <CurrencyInputPanel
                label={amountLabel}
                value={amount}
                showMaxButton={false}
                currency={currencies[Field.INPUT]}
                onUserInput={handleAmountInput}
                onMax={handleMaxAmount}
                onCurrencySelect={(currency) => onCurrencySelection(Field.INPUT, currency)}
                otherCurrency={currencies[Field.OUTPUT]}
                id="swap-currency-output"
              />
            )}
          </div>

          {options}

          <div>
            <FormRow>
              <Text>{t('Market fee')}:</Text>
              <Text bold>{t('%cost% PLANT', { cost: MARKET_FEE_IN_PLANT })}</Text>
            </FormRow>
            <Text color="warning">
              <PencilConfigIcon />
              {t('The market is currently getting build, please be patient!')}
            </Text>
          </div>

          <Button id="confirm-swap-or-send" width="100%" disabled>
            {submitLabel}
          </Button>
        </Wrapper>
      </AppBody>
    </StyledPage>
  )
}

export default OfferForm
