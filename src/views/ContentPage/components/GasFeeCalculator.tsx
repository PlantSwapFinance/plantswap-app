import React, { useState } from 'react'
import { ChainId, WNATIVE } from '@pancakeswap/sdk'
import { Box, ButtonMenu, ButtonMenuItem, Text } from '@plantswap/uikit'
import { gas as gasSnapshot } from 'config/content/snapshot.json'
import { useTranslation } from 'contexts/Localization'
import useBUSDPrice from 'hooks/useBUSDPrice'
import useGasPriceGwei from 'hooks/useGasPriceGwei'
import { getGasFee } from 'utils/calculators'
import CalculatorCard from './CalculatorCard'
import NumberField from './NumberField'

const { gasUsed, gasPriceGwei: snapshotGasPrice } = gasSnapshot

const ACTIONS = [
  { label: 'Swap', gas: gasUsed.swapFromBnb },
  { label: 'Approve', gas: gasUsed.approve },
  { label: 'Add Liquidity', gas: gasUsed.addLiquidity },
  { label: 'Stake', gas: gasUsed.stakePlant },
  { label: 'Unstake', gas: gasUsed.unstakePlant },
]

const formatSmall = (value: number) => value.toLocaleString('en-US', { maximumSignificantDigits: 3 })

const GasFeeCalculator: React.FC = () => {
  const { t } = useTranslation()
  const { gasPrice: liveGasPrice, isError } = useGasPriceGwei()
  const liveBnbPrice = useBUSDPrice(WNATIVE[ChainId.BSC])?.toFixed(2)
  const [gas, setGas] = useState(String(ACTIONS[0].gas))
  // Undefined until the reader types a price: the fields follow the live ones.
  const [typedGasPrice, setTypedGasPrice] = useState<string>()
  const [typedBnbPrice, setTypedBnbPrice] = useState<string>()

  const gasPrice = typedGasPrice ?? String(liveGasPrice ?? snapshotGasPrice)
  const bnbPrice = typedBnbPrice ?? liveBnbPrice ?? ''
  const fee = getGasFee(parseFloat(gas), parseFloat(gasPrice))
  const feeUsd = fee * parseFloat(bnbPrice)

  const results: [string, string][] = []
  if (fee > 0) {
    if (liveGasPrice !== undefined) results.push([t('BSC gas price now'), `${formatSmall(liveGasPrice)} gwei`])
    results.push([t('Network fee in BNB'), `${formatSmall(fee)} BNB`])
    if (feeUsd > 0) results.push([t('Network fee in US dollars'), `$${formatSmall(feeUsd)}`])
  }

  return (
    <>
      <Box mb="16px">
        <Text fontSize="14px" color="textSubtle" mb="4px">
          {t('Action')}
        </Text>
        {/* The words are wider than a phone */}
        <Box style={{ overflowX: 'auto' }}>
          <ButtonMenu
            activeIndex={ACTIONS.findIndex((action) => String(action.gas) === gas)}
            onItemClick={(index) => setGas(String(ACTIONS[index].gas))}
            scale="sm"
            variant="subtle"
          >
            {ACTIONS.map(({ label }) => (
              <ButtonMenuItem key={label}>{t(label)}</ButtonMenuItem>
            ))}
          </ButtonMenu>
        </Box>
      </Box>
      {isError && liveGasPrice === undefined && (
        <Text fontSize="14px" color="textSubtle" mb="16px">
          {t('The current gas price could not be read. Type the one your wallet shows.')}
        </Text>
      )}
      <CalculatorCard results={results} invalidMessage={t('Enter a gas price and an amount of gas above zero.')}>
        <NumberField label={t('Gas price (gwei)')} value={gasPrice} onChange={setTypedGasPrice} min={0} />
        <NumberField label={t('Gas used')} value={gas} onChange={setGas} min={0} />
        <NumberField label={t('BNB price (USD)')} value={bnbPrice} onChange={setTypedBnbPrice} min={0} />
      </CalculatorCard>
    </>
  )
}

export default GasFeeCalculator
