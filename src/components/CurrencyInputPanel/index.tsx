import type { Currency, Pair } from '@pancakeswap/sdk'
import { Button, Text, useModal } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import { useCurrencyBalance } from '../../state/wallet/hooks'
import CurrencySearchModal from '../SearchModal/CurrencySearchModal'
import { CurrencyLogo, DoubleCurrencyLogo } from '../Logo'
import { Input as NumericalInput } from './NumericalInput'
import SelectInputPanel from './SelectInputPanel'

/** Long symbols keep their start and end, so the button fits. */
const shortenSymbol = (symbol: string) =>
  symbol.length > 20 ? `${symbol.slice(0, 4)}...${symbol.slice(symbol.length - 5)}` : symbol

interface CurrencyInputPanelProps {
  value: string
  onUserInput: (value: string) => void
  onMax?: () => void
  showMaxButton: boolean
  label?: string
  onCurrencySelect: (currency: Currency) => void
  currency?: Currency | null
  disableCurrencySelect?: boolean
  hideBalance?: boolean
  /** Shows the logos and symbols of an LP token's pair instead of `currency`. */
  pair?: Pair | null
  otherCurrency?: Currency | null
  id: string
  showCommonBases?: boolean
}
export default function CurrencyInputPanel({
  value,
  onUserInput,
  onMax,
  showMaxButton,
  label,
  onCurrencySelect,
  currency,
  disableCurrencySelect = false,
  hideBalance = false,
  pair = null,
  otherCurrency,
  id,
  showCommonBases,
}: CurrencyInputPanelProps) {
  const { account } = useActiveWeb3React()
  const balance = useCurrencyBalance(account ?? undefined, currency ?? undefined)
  const { t } = useTranslation()

  const [onPresentCurrencyModal] = useModal(
    <CurrencySearchModal
      onCurrencySelect={onCurrencySelect}
      selectedCurrency={currency}
      otherSelectedCurrency={otherCurrency}
      showCommonBases={showCommonBases}
    />,
  )

  return (
    <SelectInputPanel
      id={id}
      label={label || t('Input')}
      labelAside={
        account && (
          <Text onClick={onMax} fontSize="14px" style={{ display: 'inline', cursor: onMax && 'pointer' }}>
            {!hideBalance && currency && balance ? t('Balance: %amount%', { amount: balance.toSignificant(6) }) : ' -'}
          </Text>
        )
      }
      input={
        <>
          <NumericalInput className="token-amount-input" value={value} onUserInput={onUserInput} />
          {account && currency && showMaxButton && (
            <Button onClick={onMax} scale="sm" variant="text">
              {t('Max')}
            </Button>
          )}
        </>
      }
      onSelect={disableCurrencySelect ? undefined : onPresentCurrencyModal}
    >
      {pair ? (
        <>
          <DoubleCurrencyLogo currency0={pair.token0} currency1={pair.token1} size={16} margin />
          <Text id="pair">
            {pair.token0.symbol}:{pair.token1.symbol}
          </Text>
        </>
      ) : (
        <>
          {currency && <CurrencyLogo currency={currency} size="24px" style={{ marginRight: '8px' }} />}
          <Text id="pair">{currency?.symbol ? shortenSymbol(currency.symbol) : t('Select a currency')}</Text>
        </>
      )}
    </SelectInputPanel>
  )
}
