import React, { useCallback, useMemo, useState } from 'react'
import styled from 'styled-components'
import type { Currency } from '@pancakeswap/sdk'
import { CurrencyAmount, Token } from '@pancakeswap/sdk'
import { ArrowBackIcon, Box, Button, CheckmarkCircleIcon, ChevronDownIcon, Flex, Message, Text } from '@plantswap/uikit'
import { Ether } from 'constants/ether'
import { useTranslation } from 'contexts/Localization'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import useToast from 'hooks/useToast'
import { useTradeExactIn } from 'hooks/Trades'
import { tryParseAmount } from 'state/swap/hooks'
import { useCurrencyBalance } from 'state/wallet/hooks'
import { maxAmountSpend } from 'utils/maxAmountSpend'
import { getTxErrorToast, isUserRejected } from 'utils/txError'
import { ALLOWED_PRICE_IMPACT_HIGH, BLOCKED_PRICE_IMPACT_NON_EXPERT } from 'config/constants'
import { CurrencyLogo } from 'components/Logo'
import { Input as NumericalInput } from 'components/CurrencyInputPanel/NumericalInput'
import Dots from 'components/Loader/Dots'
import CurrencySearch from 'components/SearchModal/CurrencySearch'
import ImportToken from 'components/SearchModal/ImportToken'
import { ZapTarget } from './useZapTarget'
import useZapIntoLp, { ZapRouteState, ZapStepId, getZapSteps, isSameToken, useZapRouteState } from './useZapIntoLp'

interface ZapPanelProps {
  target: ZapTarget
  lpSymbol: string
  onStake: (amount: string) => Promise<void> | void
  onDismiss?: () => void
  featureLabel: 'farm' | 'garden'
}

const InputBox = styled.div`
  background-color: ${({ theme }) => theme.colors.input};
  border-radius: 16px;
  box-shadow: ${({ theme }) => theme.shadows.inset};
  padding: 8px 16px;
`

const StepRow = styled(Flex)<{ state: 'todo' | 'active' | 'done' }>`
  align-items: center;
  gap: 8px;
  opacity: ${({ state }) => (state === 'todo' ? 0.6 : 1)};
`

const StepIndex = styled.span`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  font-size: 12px;
  border: 1px solid ${({ theme }) => theme.colors.textSubtle};
  color: ${({ theme }) => theme.colors.textSubtle};
`

const ZapPanel: React.FC<ZapPanelProps> = ({ target, lpSymbol, onStake, onDismiss, featureLabel }) => {
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()
  const { toastSuccess, toastError } = useToast()
  const { tokenA, tokenB } = target

  const [view, setView] = useState<'form' | 'search' | 'import'>('form')
  const [importToken, setImportToken] = useState<Token | undefined>()
  // Most wallets hold BNB rather than WBNB, so start from BNB when the pair has a WBNB side.
  const [input, setInput] = useState<Currency>(() =>
    isSameToken(Ether, tokenA) || isSameToken(Ether, tokenB) ? Ether : tokenB,
  )
  const [typedValue, setTypedValue] = useState('')
  const [activeStep, setActiveStep] = useState<ZapStepId | null>(null)
  const [doneSteps, setDoneSteps] = useState<ZapStepId[]>([])
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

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
  const halfAmountA = useMemo(
    () => (amountIn && !aIsInput ? tryParseAmountRaw(input, halfA) : undefined),
    [amountIn, aIsInput, input, halfA],
  )
  const halfAmountB = useMemo(
    () => (amountIn && !bIsInput ? tryParseAmountRaw(input, halfB) : undefined),
    [amountIn, bIsInput, input, halfB],
  )
  const tradeA = useTradeExactIn(halfAmountA, tokenA)
  const tradeB = useTradeExactIn(halfAmountB, tokenB)

  const steps = useMemo(() => getZapSteps({ input }, target, lpSymbol), [input, target, lpSymbol])

  const priceImpact = useMemo(() => {
    const impacts = [tradeA?.priceImpact, tradeB?.priceImpact].filter(Boolean)
    if (impacts.length === 0) return undefined
    return impacts.reduce((worst, current) => (current.greaterThan(worst) ? current : worst))
  }, [tradeA, tradeB])

  const pending = activeStep !== null
  const insufficientBalance = Boolean(amountIn && maxSpend && amountIn.greaterThan(maxSpend))
  const missingRoute = Boolean(amountIn && ((!aIsInput && !tradeA) || (!bIsInput && !tradeB)))
  const impactBlocked = Boolean(priceImpact && priceImpact.greaterThan(BLOCKED_PRICE_IMPACT_NON_EXPERT))

  const zap = useZapIntoLp(target, onStake)

  const handleSelect = useCallback((currency: Currency) => {
    setInput(currency)
    setTypedValue('')
    setErrorMessage(null)
    setView('form')
  }, [])

  const handleConfirm = async () => {
    if (!amountIn) return
    setErrorMessage(null)
    setDoneSteps([])
    let current: ZapStepId | null = null
    try {
      const staked = await zap({ input, amountIn, halfA, halfB, tradeA, tradeB }, (step) => {
        if (current) {
          const finished = current
          setDoneSteps((previous) => [...previous, finished])
        }
        current = step
        setActiveStep(step)
      })
      toastSuccess(
        t('Staked!'),
        t('%amount% %symbol% was added and staked in the %featureLabel%', {
          amount: Number(staked).toLocaleString(undefined, { maximumFractionDigits: 6 }),
          symbol: lpSymbol,
          featureLabel,
        }),
      )
      onDismiss?.()
    } catch (error) {
      console.error(error)
      const { title, description } = getTxErrorToast(error)
      toastError(t(title), t(description))
      if (!isUserRejected(error)) {
        setErrorMessage(error instanceof Error ? error.message : String(error))
      }
    } finally {
      setActiveStep(null)
    }
  }

  if (view === 'search') {
    return (
      <Box>
        <Button
          variant="text"
          scale="sm"
          px="0"
          mb="16px"
          onClick={() => setView('form')}
          startIcon={<ArrowBackIcon />}
        >
          {t('Back')}
        </Button>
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
        <Button
          variant="text"
          scale="sm"
          px="0"
          mb="16px"
          onClick={() => setView('search')}
          startIcon={<ArrowBackIcon />}
        >
          {t('Back')}
        </Button>
        <ImportToken tokens={[importToken]} handleCurrencySelect={handleSelect} />
      </Box>
    )
  }

  const stepState = (id: ZapStepId): 'todo' | 'active' | 'done' =>
    doneSteps.includes(id) ? 'done' : activeStep === id ? 'active' : 'todo'

  const buttonLabel = () => {
    if (pending) return <Dots>{t('Confirming')}</Dots>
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
      <InputBox>
        <Flex justifyContent="space-between" alignItems="center" mb="4px">
          <Text fontSize="14px">{t('Pay with')}</Text>
          <Text fontSize="14px" color="textSubtle">
            {t('Balance: %balance%', { balance: balance?.toSignificant(6) ?? '0' })}
          </Text>
        </Flex>
        <Flex alignItems="center">
          <NumericalInput
            className="zap-amount-input"
            value={typedValue}
            onUserInput={(value) => {
              setTypedValue(value)
              setErrorMessage(null)
            }}
            disabled={pending}
          />
          {maxSpend && maxSpend.greaterThan(0) && (
            <Button scale="sm" variant="text" onClick={() => setTypedValue(maxSpend.toExact())} disabled={pending}>
              {t('Max')}
            </Button>
          )}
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
        </Flex>
      </InputBox>

      {amountIn && (tradeA || aIsInput) && (tradeB || bIsInput) && (
        <Box mt="12px">
          <Text fontSize="14px" color="textSubtle">
            {t('You will add about')}
          </Text>
          <Text fontSize="14px">
            {aIsInput ? tryParseAmountRaw(tokenA, halfA)?.toSignificant(6) : tradeA?.outputAmount.toSignificant(6)}{' '}
            {tokenA.symbol} +{' '}
            {bIsInput ? tryParseAmountRaw(tokenB, halfB)?.toSignificant(6) : tradeB?.outputAmount.toSignificant(6)}{' '}
            {tokenB.symbol}
          </Text>
          {priceImpact && (
            <Text fontSize="14px" color={priceImpact.greaterThan(ALLOWED_PRICE_IMPACT_HIGH) ? 'failure' : 'textSubtle'}>
              {t('Price impact: %impact%%', { impact: priceImpact.toFixed(2) })}
            </Text>
          )}
        </Box>
      )}

      <Box mt="16px">
        <Text fontSize="12px" color="textSubtle" bold mb="8px" style={{ textTransform: 'uppercase' }}>
          {t('Transactions to confirm')}
        </Text>
        {steps.map((step, index) => {
          const state = stepState(step.id)
          return (
            <StepRow key={step.id} state={state} mb="6px">
              {state === 'done' ? (
                <CheckmarkCircleIcon color="success" width="20px" />
              ) : (
                <StepIndex>{index + 1}</StepIndex>
              )}
              <Text fontSize="14px" bold={state === 'active'}>
                {state === 'active' ? <Dots>{step.label}</Dots> : step.label}
              </Text>
            </StepRow>
          )
        })}
        <Text fontSize="12px" color="textSubtle" mt="4px">
          {t('Approvals already given are skipped. Dust left over by the pair ratio stays in your wallet.')}
        </Text>
      </Box>

      {routeState === ZapRouteState.INVALID && (
        <Message variant="warning" mt="16px">
          {t('This LP is not from the swap router’s exchange, so it can’t be built here. Use “Get %symbol%” instead.', {
            symbol: lpSymbol,
          })}
        </Message>
      )}
      {errorMessage && (
        <Message variant="danger" mt="16px">
          <Text fontSize="14px">
            {t('The conversion stopped: %reason%. Tokens already swapped stay in your wallet.', {
              reason: errorMessage.length > 160 ? `${errorMessage.slice(0, 160)}…` : errorMessage,
            })}
          </Text>
        </Message>
      )}

      <Flex mt="24px" style={{ gap: '8px' }}>
        <Button variant="secondary" onClick={onDismiss} width="100%" disabled={pending}>
          {t('Cancel')}
        </Button>
        <Button
          width="100%"
          onClick={handleConfirm}
          disabled={
            pending ||
            routeState !== ZapRouteState.VALID ||
            !amountIn ||
            insufficientBalance ||
            missingRoute ||
            impactBlocked
          }
        >
          {buttonLabel()}
        </Button>
      </Flex>
    </Box>
  )
}

function tryParseAmountRaw(currency: Currency, raw: bigint) {
  return raw > 0n ? CurrencyAmount.fromRawAmount(currency, raw) : undefined
}

export default ZapPanel
