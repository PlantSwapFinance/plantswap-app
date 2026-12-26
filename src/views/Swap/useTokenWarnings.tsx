import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Currency, Token } from '@pancakeswap/sdk'
import { useModal } from '@plantswap/uikit'
import SwapWarningTokens from 'config/constants/swapWarningTokens'
import { useAllTokens, useCurrency } from 'hooks/Tokens'
import { getAddress } from 'utils/addressHelpers'
import ImportTokenWarningModal from './components/ImportTokenWarningModal'
import SwapWarningModal from './components/SwapWarningModal'

const hasSwapWarning = (currency: Currency): currency is Token =>
  Object.values(SwapWarningTokens).some(({ address }) => (currency as Token).address === getAddress(address))

/** Asks before trading tokens that came in with the URL and are on no active list. */
export function useImportTokenWarning(currencyIds?: { inputCurrencyId?: string; outputCurrencyId?: string }) {
  const navigate = useNavigate()
  const defaultTokens = useAllTokens()
  const inputCurrency = useCurrency(currencyIds?.inputCurrencyId)
  const outputCurrency = useCurrency(currencyIds?.outputCurrencyId)

  const unlistedTokens = useMemo(
    () =>
      [inputCurrency, outputCurrency].filter((c): c is Token => c instanceof Token && !(c.address in defaultTokens)),
    [inputCurrency, outputCurrency, defaultTokens],
  )

  const [onPresentImportTokenWarningModal] = useModal(
    <ImportTokenWarningModal tokens={unlistedTokens} onCancel={() => navigate('/swap/')} />,
  )

  useEffect(() => {
    if (unlistedTokens.length > 0) {
      onPresentImportTokenWarningModal()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unlistedTokens.length])
}

/** Returns a callback for each picked token, which opens the notice of tokens that trade in a special way. */
export function useSwapWarning() {
  const [warningCurrency, setWarningCurrency] = useState<Token | null>(null)
  const [onPresentSwapWarningModal] = useModal(<SwapWarningModal swapCurrency={warningCurrency} />)

  useEffect(() => {
    if (warningCurrency) {
      onPresentSwapWarningModal()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [warningCurrency])

  return useCallback((currency: Currency) => {
    setWarningCurrency(hasSwapWarning(currency) ? currency : null)
  }, [])
}
