import type { Currency, Price } from '@pancakeswap/sdk'
import { Text, AutoRenewIcon } from '@plantswap/uikit'
import { StyledBalanceMaxMini } from './styleds'
import { useTranslation } from 'contexts/Localization'

interface TradePriceProps {
  price?: Price<Currency, Currency>
  showInverted: boolean
  setShowInverted: (showInverted: boolean) => void
}

export default function TradePrice({ price, showInverted, setShowInverted }: TradePriceProps) {
  const { t } = useTranslation()
  const formattedPrice = showInverted ? price?.toSignificant(6) : price?.invert()?.toSignificant(6)

  const show = Boolean(price?.baseCurrency && price?.quoteCurrency)
  const getLabel = (quote?: Currency, base?: Currency) =>
    t('%quote% per %base%', { quote: quote?.symbol ?? '', base: base?.symbol ?? '' })
  const label = showInverted
    ? getLabel(price?.quoteCurrency, price?.baseCurrency)
    : getLabel(price?.baseCurrency, price?.quoteCurrency)

  return (
    <Text style={{ justifyContent: 'center', alignItems: 'center', display: 'flex' }}>
      {show ? (
        <>
          {formattedPrice ?? '-'} {label}
          <StyledBalanceMaxMini onClick={() => setShowInverted(!showInverted)}>
            <AutoRenewIcon width="14px" />
          </StyledBalanceMaxMini>
        </>
      ) : (
        '-'
      )}
    </Text>
  )
}
