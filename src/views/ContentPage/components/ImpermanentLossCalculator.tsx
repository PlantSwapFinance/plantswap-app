import React, { useState } from 'react'
import { useTranslation } from 'contexts/Localization'
import { getLiquidityOutcome } from 'utils/calculators'
import CalculatorCard from './CalculatorCard'
import NumberField from './NumberField'

const formatUsd = (value: number) => value.toLocaleString('en-US', { style: 'currency', currency: 'USD' })

const ImpermanentLossCalculator: React.FC = () => {
  const { t } = useTranslation()
  const [deposit, setDeposit] = useState('1000')
  const [changeA, setChangeA] = useState('100')
  const [changeB, setChangeB] = useState('0')

  const { impermanentLoss, holdValue, poolValue } = getLiquidityOutcome(
    parseFloat(deposit),
    parseFloat(changeA),
    parseFloat(changeB),
  )
  const isValid = parseFloat(deposit) > 0 && Number.isFinite(impermanentLoss)
  const results: [string, string][] = isValid
    ? [
        [t('Impermanent loss'), `${Math.abs(impermanentLoss * 100).toFixed(2)}%`],
        [t('Value if you had held both tokens'), formatUsd(holdValue)],
        [t('Value in the pool, before fees and rewards'), formatUsd(poolValue)],
        [t('Difference'), formatUsd(poolValue - holdValue)],
      ]
    : []

  return (
    <CalculatorCard
      results={results}
      invalidMessage={t('Enter a deposit above zero and price changes greater than -100%.')}
    >
      <NumberField label={t('Total deposit (USD)')} value={deposit} onChange={setDeposit} min={0} />
      <NumberField label={t('Token A price change (%)')} value={changeA} onChange={setChangeA} min={-99.99} />
      <NumberField label={t('Token B price change (%)')} value={changeB} onChange={setChangeB} min={-99.99} />
    </CalculatorCard>
  )
}

export default ImpermanentLossCalculator
