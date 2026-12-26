import { useMemo, useState } from 'react'
import type { Currency } from '@pancakeswap/sdk'
import { CurrencyAmount, Token } from '@pancakeswap/sdk'
import { ArrowBackIcon, Box, Button, ChevronDownIcon, Text } from '@plantswap/uikit'
import { Ether } from 'constants/ether'
import { useTranslation } from 'contexts/Localization'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import { useTradeExactIn } from 'hooks/Trades'
import { tryParseAmount } from 'state/swap/hooks'
import { useCurrencyBalance } from 'state/wallet/hooks'
import { maxAmountSpend } from 'utils/maxAmountSpend'
import { ALLOWED_PRICE_IMPACT_HIGH, BLOCKED_PRICE_IMPACT_NON_EXPERT } from 'config/constants'
import { CurrencyLogo } from 'components/Logo'
import CurrencySearch from 'components/SearchModal/CurrencySearch'
import ImportToken from 'components/SearchModal/ImportToken'
import AmountBox from './AmountBox'
import StakeFlowFooter from './StakeFlowFooter'
import useStakeFlow, { StakePanelProps } from './useStakeFlow'
import useZapIntoLp, { ZapStepId, getZapSteps, isSameToken } from './useZapIntoLp'
import useZapRouteState, { ZapRouteState } from './useZapRouteState'
import { ZapTarget } from './useZapTarget'

interface ZapPanelProps extends StakePanelProps {
  target: ZapTarget
}

const toAmount = (currency: Currency, raw: bigint) =>
  raw > 0n ? CurrencyAmount.fromRawAmount(currency, raw) : undefined

const BackButton = ({ onClick }: { onClick: () => void }) => {
  const { t } = useTranslation()
  return (
    <Button variant="text" scale="sm" px="0" mb="16px" onClick={onClick} startIcon={<ArrowBackIcon />}>
      {t('Back')}
    </Button>
  )
}

/** Deposit flow that converts any token into both of the pair's, adds them as liquidity and stakes the LP. */
const ZapPanel = ({ target, lpSymbol, onStake, onDismiss, featureLabel }: ZapPanelProps) => {
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()
  const { tokenA, tokenB } = target

  const [view, setView] = useState<'form' | 'search' | 'import'>('form')
  const [importToken, setImportToken] = useState<Token | undefined>()
  // Most wallets hold BNB rather than WBNB, so start from BNB when the pair has a WBNB side.
  const [input, setInput] = useState<Currency>(() =>
    isSameToken(Ether, tokenA) || isSameToken(Ether, tokenB) ? Ether : tokenB,
  )
  const [typedValue, setTypedValue] = useState('')
  const { run, getStepState, pending, stopReason, clearStopReason } = useStakeFlow<ZapStepId>({
    lpSymbol,
    onDismiss,
    featureLabel,
  })

  const routeState = useZapRouteState(target)
  const balance = useCurrencyBalance(account ?? undefined, input)
  const maxSpend = maxAmountSpend(balance)
  const amountIn = useMemo(() => tryParseAmount(typedValue, input), [typedValue, input])

  const aIsInput = isSameToken(input, tokenA)
  const bIsInput = isSameToken(input, tokenB)
  const [halfA, halfB] = useMemo(() => {
    if (!amountIn) return [0n, 0n]
    const half = amountIn.quotient / 2n
    return [half, amountIn.quotient - half]
  }, [amountIn])
  const halfAmountA = useMemo(() => (aIsInput ? undefined : toAmount(input, halfA)), [aIsInput, input, halfA])
  const halfAmountB = useMemo(() => (bIsInput ? undefined : toAmount(input, halfB)), [bIsInput, input, halfB])
  const tradeA = useTradeExactIn(halfAmountA, tokenA)
  const tradeB = useTradeExactIn(halfAmountB, tokenB)

  const steps = useMemo(() => getZapSteps({ input }, target, lpSymbol), [input, target, lpSymbol])

  const priceImpact = useMemo(() => {
    const impacts = [tradeA?.priceImpact, tradeB?.priceImpact].filter(Boolean)
    if (impacts.length === 0) return undefined
    return impacts.reduce((worst, current) => (current.greaterThan(worst) ? current : worst))
  }, [tradeA, tradeB])

  const insufficientBalance = Boolean(amountIn && maxSpend && amountIn.greaterThan(maxSpend))
  const missingRoute = Boolean(amountIn && ((!aIsInput && !tradeA) || (!bIsInput && !tradeB)))
  const impactBlocked = Boolean(priceImpact && priceImpact.greaterThan(BLOCKED_PRICE_IMPACT_NON_EXPERT))

  const zap = useZapIntoLp(target, onStake)

  const handleInput = (value: string) => {
    setTypedValue(value)
    clearStopReason()
  }

  const handleSelect = (currency: Currency) => {
    setInput(currency)
    handleInput('')
    setView('form')
  }

  const handleConfirm = () => {
    if (!amountIn) return
    void run((onStepStart) => zap({ input, amountIn, halfA, halfB, tradeA, tradeB }, onStepStart))
  }

  if (view === 'search') {
    return (
      <Box>
        <BackButton onClick={() => setView('form')} />
        <CurrencySearch
          selectedCurrency={input}
          onCurrencySelect={handleSelect}
          showCommonBases
          showImportView={() => setView('import')}
          setImportToken={setImportToken}
        />
      </Box>
    )
  }

  if (view === 'import' && importToken) {
    return (
      <Box>
        <BackButton onClick={() => setView('search')} />
        <ImportToken tokens={[importToken]} handleCurrencySelect={handleSelect} />
      </Box>
    )
  }

  const confirmLabel = () => {
    if (routeState === ZapRouteState.LOADING) return t('Checking pair')
    if (routeState === ZapRouteState.INVALID) return t('Conversion unavailable')
    if (!amountIn) return t('Enter an amount')
    if (insufficientBalance) return t('Insufficient %symbol% balance', { symbol: input.symbol })
    if (missingRoute) return t('No route for this token')
    if (impactBlocked) return t('Price impact too high')
    return t('Convert & stake')
  }

  return (
    <Box maxWidth="420px">
      <Text fontSize="14px" color="textSubtle" mb="16px">
        {t(
          'Pay with any token: half is swapped into %tokenA% and half into %tokenB%, added as liquidity, then staked.',
          {
            tokenA: tokenA.symbol,
            tokenB: tokenB.symbol,
          },
        )}
      </Text>
      <AmountBox
        label={t('Pay with')}
        inputClassName="zap-amount-input"
        value={typedValue}
        onUserInput={handleInput}
        balance={balance}
        max={maxSpend}
        disabled={pending}
      >
        <Button
          scale="sm"
          variant="tertiary"
          onClick={() => setView('search')}
          disabled={pending}
          endIcon={<ChevronDownIcon />}
        >
          <CurrencyLogo currency={input} size="20px" style={{ marginRight: '6px' }} />
          {input.symbol}
        </Button>
      </AmountBox>

      {amountIn && (tradeA || aIsInput) && (tradeB || bIsInput) && (
        <Box mt="12px">
          <Text fontSize="14px" color="textSubtle">
            {t('You will add about')}
          </Text>
          <Text fontSize="14px">
            {aIsInput ? toAmount(tokenA, halfA)?.toSignificant(6) : tradeA?.outputAmount.toSignificant(6)}{' '}
            {tokenA.symbol} +{' '}
            {bIsInput ? toAmount(tokenB, halfB)?.toSignificant(6) : tradeB?.outputAmount.toSignificant(6)}{' '}
            {tokenB.symbol}
          </Text>
          {priceImpact && (
            <Text fontSize="14px" color={priceImpact.greaterThan(ALLOWED_PRICE_IMPACT_HIGH) ? 'failure' : 'textSubtle'}>
              {t('Price impact: %impact%%', { impact: priceImpact.toFixed(2) })}
            </Text>
          )}
        </Box>
      )}

      <StakeFlowFooter
        steps={steps.map((step) => ({ ...step, state: getStepState(step.id) }))}
        lpSymbol={lpSymbol}
        routeState={routeState}
        error={
          stopReason &&
          t('The conversion stopped: %reason%. Tokens already swapped stay in your wallet.', { reason: stopReason })
        }
        pending={pending}
        onDismiss={onDismiss}
        onConfirm={handleConfirm}
        confirmDisabled={!amountIn || insufficientBalance || missingRoute || impactBlocked}
        confirmLabel={confirmLabel()}
      />
    </Box>
  )
}

export default ZapPanel
