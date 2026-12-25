import React from 'react'
import styled from 'styled-components'
import type { Currency, CurrencyAmount } from '@pancakeswap/sdk'
import { Flex, Text } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import { LightCard } from 'components/Card'
import PercentSlider from 'components/PercentSlider'
import { PRICE_CHANGES, TODAY, formatLoss, getPriceChangeOutcome, getPriceRatio, isPricedFirst } from './priceChange'

const Facts = styled.dl`
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 4px 12px;
  margin: 12px 0 0;

  dd {
    margin: 0;
    text-align: right;
  }
`

const formatNumber = (value: number): string => value.toLocaleString(undefined, { maximumSignificantDigits: 4 })

export const formatChange = (change: number): string => {
  if (change === 0) return '0%'
  return `${change > 0 ? '+' : '−'}${Math.abs(change)}%`
}

/** The result in one sentence, for the form and for the pond beside it. */
export const usePriceChangeText = (first: Currency, second: Currency, step: number): string => {
  const { t } = useTranslation()
  const change = PRICE_CHANGES[step]
  const [priced, quote] = isPricedFirst(first, second) ? [first, second] : [second, first]
  const data = {
    token: priced.symbol ?? '',
    quote: quote.symbol ?? '',
    change: Math.abs(change),
    loss: formatLoss(getPriceChangeOutcome(1, 1, getPriceRatio(change)).loss),
  }
  if (change === 0) return t('At the price of today, a deposit is worth the same as holding both tokens.')
  return change > 0
    ? t(
        'If %token% goes up %change%% against %quote%, a deposit is worth %loss%% less than holding both tokens, before fees.',
        data,
      )
    : t(
        'If %token% goes down %change%% against %quote%, a deposit is worth %loss%% less than holding both tokens, before fees.',
        data,
      )
}

interface PriceChangeCardProps {
  currencies: [Currency, Currency]
  amounts: [CurrencyAmount<Currency> | undefined, CurrencyAmount<Currency> | undefined]
  /** Place in PRICE_CHANGES. */
  step: number
  onStep: (step: number) => void
}

/** What a price change would do to the deposit, known as impermanent loss. */
const PriceChangeCard: React.FC<PriceChangeCardProps> = ({ currencies, amounts, step, onStep }) => {
  const { t } = useTranslation()
  const text = usePriceChangeText(...currencies, step)
  const change = PRICE_CHANGES[step]

  const first = isPricedFirst(...currencies)
  const [priced, quote] = first ? currencies : [currencies[1], currencies[0]]
  const [pricedAmount, quoteAmount] = first ? amounts : [amounts[1], amounts[0]]
  const outcome =
    pricedAmount && quoteAmount
      ? getPriceChangeOutcome(Number(pricedAmount.toExact()), Number(quoteAmount.toExact()), getPriceRatio(change))
      : null

  return (
    <LightCard padding="1rem" borderRadius="20px" id="price-change">
      <Flex justifyContent="space-between" mb="8px" style={{ gap: '8px' }}>
        <Text fontSize="14px">{t('What if the price of %token% changes?', { token: priced.symbol ?? '' })}</Text>
        <Text fontSize="14px" bold>
          {formatChange(change)}
        </Text>
      </Flex>
      <PercentSlider
        name="price-change"
        min={0}
        max={PRICE_CHANGES.length - 1}
        value={step}
        onValueChanged={onStep}
        aria-label={t('Price of %token% in %quote%', { token: priced.symbol ?? '', quote: quote.symbol ?? '' })}
        aria-valuetext={`${formatChange(change)}. ${text}`}
      />
      <Flex justifyContent="space-between" mb="8px" aria-hidden="true">
        <Text fontSize="12px" color="textSubtle">
          {formatChange(PRICE_CHANGES[0])}
        </Text>
        <Text fontSize="12px" color="textSubtle">
          {t('Today')}
        </Text>
        <Text fontSize="12px" color="textSubtle">
          {formatChange(PRICE_CHANGES[PRICE_CHANGES.length - 1])}
        </Text>
      </Flex>
      <Text fontSize="14px">{text}</Text>
      {outcome && step !== TODAY && (
        <Facts>
          <Text as="dt" fontSize="14px" color="textSubtle">
            {t('Holding both')}
          </Text>
          <Text as="dd" fontSize="14px">
            {t('worth %amount% %symbol%', { amount: formatNumber(outcome.holdValue), symbol: quote.symbol ?? '' })}
          </Text>
          <Text as="dt" fontSize="14px" color="textSubtle">
            {t('In the pool')}
          </Text>
          <Text as="dd" fontSize="14px">
            {t('worth %amount% %symbol%', { amount: formatNumber(outcome.poolValue), symbol: quote.symbol ?? '' })}
          </Text>
          <Text as="dt" fontSize="14px" color="textSubtle">
            {t('You would take out')}
          </Text>
          <Text as="dd" fontSize="14px">
            {`${formatNumber(outcome.pricedAmount)} ${priced.symbol} + ${formatNumber(outcome.quoteAmount)} ${quote.symbol}`}
          </Text>
        </Facts>
      )}
      <Text fontSize="12px" color="textSubtle" mt="8px">
        {t(
          'A what-if, not a forecast. This difference is called impermanent loss. Trading fees may or may not make up for it.',
        )}
      </Text>
    </LightCard>
  )
}

export default PriceChangeCard
