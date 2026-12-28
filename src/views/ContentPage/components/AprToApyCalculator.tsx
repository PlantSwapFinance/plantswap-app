import React, { useState } from 'react'
import { Box, ButtonMenu, ButtonMenuItem, Text } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import { aprToApy, getCompoundedBalance } from 'utils/calculators'
import CalculatorCard from './CalculatorCard'
import NumberField from './NumberField'

const FREQUENCIES = [
  { label: 'Daily', perYear: 365 },
  { label: 'Weekly', perYear: 52 },
  { label: 'Monthly', perYear: 12 },
  { label: 'Never', perYear: 0 },
]

const formatAmount = (value: number) => value.toLocaleString('en-US', { maximumFractionDigits: 2 })

const AprToApyCalculator: React.FC = () => {
  const { t } = useTranslation()
  const [apr, setApr] = useState('50')
  const [principal, setPrincipal] = useState('1000')
  const [days, setDays] = useState('365')
  const [frequency, setFrequency] = useState(0)

  const { perYear } = FREQUENCIES[frequency]
  const rate = parseFloat(apr)
  const start = parseFloat(principal)
  const balance = getCompoundedBalance(start, rate, perYear, parseFloat(days))
  const isValid = rate >= 0 && start > 0 && parseFloat(days) >= 0 && Number.isFinite(balance)
  const results: [string, string][] = isValid
    ? [
        [t('APY'), `${formatAmount(aprToApy(rate, perYear))}%`],
        [t('Balance at the end'), formatAmount(balance)],
        [t('Rewards earned'), formatAmount(balance - start)],
        [
          t('Extra earned by compounding'),
          formatAmount(balance - getCompoundedBalance(start, rate, 0, parseFloat(days))),
        ],
      ]
    : []

  return (
    <>
      <Box mb="16px">
        <Text fontSize="14px" color="textSubtle" mb="4px">
          {t('Compound')}
        </Text>
        {/* The four words are wider than a phone in some languages */}
        <Box style={{ overflowX: 'auto' }}>
          <ButtonMenu activeIndex={frequency} onItemClick={setFrequency} scale="sm" variant="subtle">
            {FREQUENCIES.map(({ label }) => (
              <ButtonMenuItem key={label}>{t(label)}</ButtonMenuItem>
            ))}
          </ButtonMenu>
        </Box>
      </Box>
      <CalculatorCard results={results} invalidMessage={t('Enter a rate, an amount above zero and a number of days.')}>
        <NumberField label={t('APR (%)')} value={apr} onChange={setApr} min={0} />
        <NumberField label={t('Starting amount (tokens)')} value={principal} onChange={setPrincipal} min={0} />
        <NumberField label={t('Days')} value={days} onChange={setDays} min={0} />
      </CalculatorCard>
    </>
  )
}

export default AprToApyCalculator
