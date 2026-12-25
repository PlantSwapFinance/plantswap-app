import React, { useState } from 'react'
import { useTranslation } from 'contexts/Localization'
import { getMaxTrade, getSwapOutcome } from 'utils/calculators'
import CalculatorCard from './CalculatorCard'
import NumberField from './NumberField'

const formatUsd = (value: number) => value.toLocaleString('en-US', { style: 'currency', currency: 'USD' })

const PriceImpactCalculator: React.FC = () => {
  const { t } = useTranslation()
  const [amount, setAmount] = useState('1000')
  const [poolValue, setPoolValue] = useState('100000')
  const [slippage, setSlippage] = useState('0.5')

  const trade = parseFloat(amount)
  const pool = parseFloat(poolValue)
  const tolerance = parseFloat(slippage)
  const { priceImpact, received, minimumReceived } = getSwapOutcome(trade, pool, tolerance)
  const isValid = trade > 0 && tolerance >= 0 && Number.isFinite(priceImpact)
  const results: [string, string][] = isValid
    ? [
        [t('Price impact'), `${(priceImpact * 100).toFixed(2)}%`],
        [t('Value received, after the 0.25% fee'), formatUsd(received)],
        [t('Minimum received at your slippage tolerance'), formatUsd(minimumReceived)],
        [t('Largest trade with 1% price impact'), formatUsd(getMaxTrade(pool, 0.01))],
      ]
    : []

  return (
    <CalculatorCard
      results={results}
      invalidMessage={t('Enter a trade and a pool above zero, and a slippage of 0 or more.')}
    >
      <NumberField label={t('Trade (USD)')} value={amount} onChange={setAmount} min={0} />
      <NumberField label={t('Pool liquidity, both tokens (USD)')} value={poolValue} onChange={setPoolValue} min={0} />
      <NumberField label={t('Slippage tolerance (%)')} value={slippage} onChange={setSlippage} min={0} />
    </CalculatorCard>
  )
}

export default PriceImpactCalculator
