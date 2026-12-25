import React, { useState } from 'react'
import { useTranslation } from 'contexts/Localization'
import { getFarmingOutcome } from 'utils/calculators'
import CalculatorCard from './CalculatorCard'
import NumberField from './NumberField'

const formatUsd = (value: number) => value.toLocaleString('en-US', { style: 'currency', currency: 'USD' })

const YieldFarmingCalculator: React.FC = () => {
  const { t } = useTranslation()
  const [deposit, setDeposit] = useState('1000')
  const [apr, setApr] = useState('40')
  const [days, setDays] = useState('90')
  const [changeA, setChangeA] = useState('50')
  const [changeB, setChangeB] = useState('0')

  const period = parseFloat(days)
  const { holdValue, poolValue, rewards, finalValue, breakEvenDays } = getFarmingOutcome(
    parseFloat(deposit),
    parseFloat(apr),
    period,
    parseFloat(changeA),
    parseFloat(changeB),
  )
  const isValid = parseFloat(deposit) > 0 && parseFloat(apr) >= 0 && period >= 0 && Number.isFinite(finalValue)
  const results: [string, string][] = isValid
    ? [
        [t('Rewards earned'), formatUsd(rewards)],
        [t('Lost to impermanent loss'), formatUsd(holdValue - poolValue)],
        [t('Value at the end, with rewards'), formatUsd(finalValue)],
        [t('Value if you had held both tokens'), formatUsd(holdValue)],
        [t('Farming compared with holding'), formatUsd(finalValue - holdValue)],
        [
          t('Days of rewards to make up for the loss'),
          Number.isFinite(breakEvenDays) ? Math.ceil(breakEvenDays).toLocaleString('en-US') : t('Never'),
        ],
      ]
    : []

  return (
    <CalculatorCard
      results={results}
      invalidMessage={t('Enter a deposit above zero, a rate, a number of days and price changes greater than -100%.')}
    >
      <NumberField label={t('Total deposit (USD)')} value={deposit} onChange={setDeposit} min={0} />
      <NumberField label={t('APR, rewards and fees (%)')} value={apr} onChange={setApr} min={0} />
      <NumberField label={t('Days')} value={days} onChange={setDays} min={0} />
      <NumberField label={t('Token A price change (%)')} value={changeA} onChange={setChangeA} min={-99.99} />
      <NumberField label={t('Token B price change (%)')} value={changeB} onChange={setChangeB} min={-99.99} />
    </CalculatorCard>
  )
}

export default YieldFarmingCalculator
