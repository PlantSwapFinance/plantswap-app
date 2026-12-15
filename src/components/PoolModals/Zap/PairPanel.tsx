import React, { useMemo, useState } from 'react'
import styled from 'styled-components'
import type { Currency } from '@pancakeswap/sdk'
import { CurrencyAmount } from '@pancakeswap/sdk'
import { formatUnits } from 'ethers'
import { Box, Button, CheckmarkCircleIcon, Flex, Message, Text } from '@plantswap/uikit'
import { Ether } from 'constants/ether'
import { useTranslation } from 'contexts/Localization'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import useToast from 'hooks/useToast'
import { tryParseAmount } from 'state/swap/hooks'
import { useCurrencyBalances } from 'state/wallet/hooks'
import { maxAmountSpend } from 'utils/maxAmountSpend'
import { getTxErrorToast, isUserRejected } from 'utils/txError'
import { CurrencyLogo } from 'components/Logo'
import { Input as NumericalInput } from 'components/CurrencyInputPanel/NumericalInput'
import Dots from 'components/Loader/Dots'
import { ZapTarget } from './useZapTarget'
import { ZapRouteState, isSameToken, useZapRouteState } from './useZapIntoLp'
import useAddPairAndStake, { PairStepId, estimateMintedLp, getPairSteps, usePairReserves } from './useAddPairAndStake'

interface PairPanelProps {
  target: ZapTarget
  lpSymbol: string
  onStake: (amount: string) => Promise<void> | void
  onDismiss?: () => void
  featureLabel: 'farm' | 'garden'
}

type Side = 'a' | 'b'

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

/** Uniswap V2 `quote`: the amount of the other side that matches `amount` at the pair's ratio. */
const quote = (amount: bigint, reserveIn: bigint, reserveOut: bigint): bigint =>
  reserveIn > 0n ? (amount * reserveOut) / reserveIn : 0n

/**
 * Deposit flow for users who already hold both tokens of the pair: enter an amount of either token,
 * the other is filled in at the pair's current ratio, then liquidity is added and the LP is staked.
 */
const PairPanel: React.FC<PairPanelProps> = ({ target, lpSymbol, onStake, onDismiss, featureLabel }) => {
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()
  const { toastSuccess, toastError } = useToast()
  const { tokenA, tokenB } = target

  // Most wallets hold BNB rather than WBNB, so a WBNB side starts as BNB; the user can switch.
  const wbnbSide: Side | null = isSameToken(Ether, tokenA) ? 'a' : isSameToken(Ether, tokenB) ? 'b' : null
  const [useNative, setUseNative] = useState(true)
  const currencyA: Currency = wbnbSide === 'a' && useNative ? Ether : tokenA
  const currencyB: Currency = wbnbSide === 'b' && useNative ? Ether : tokenB

  const [independentSide, setIndependentSide] = useState<Side>('a')
  const [typedValue, setTypedValue] = useState('')
  const [activeStep, setActiveStep] = useState<PairStepId | null>(null)
  const [doneSteps, setDoneSteps] = useState<PairStepId[]>([])
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const routeState = useZapRouteState(target)
  const reserves = usePairReserves(target)
  const currencies = useMemo(() => [currencyA, currencyB], [currencyA, currencyB])
  const [balanceA, balanceB] = useCurrencyBalances(account ?? undefined, currencies)
  const maxA = maxAmountSpend(balanceA)
  const maxB = maxAmountSpend(balanceB)

  const [amountA, amountB] = useMemo((): [bigint, bigint] => {
    const independentCurrency = independentSide === 'a' ? currencyA : currencyB
    const parsed = tryParseAmount(typedValue, independentCurrency)?.quotient ?? 0n
    if (parsed === 0n || !reserves) return independentSide === 'a' ? [parsed, 0n] : [0n, parsed]
    return independentSide === 'a'
      ? [parsed, quote(parsed, reserves.reserveA, reserves.reserveB)]
      : [quote(parsed, reserves.reserveB, reserves.reserveA), parsed]
  }, [independentSide, typedValue, currencyA, currencyB, reserves])

  const displayValue = (side: Side): string => {
    if (side === independentSide) return typedValue
    const amount = side === 'a' ? amountA : amountB
    const currency = side === 'a' ? currencyA : currencyB
    return amount > 0n ? CurrencyAmount.fromRawAmount(currency, amount.toString()).toSignificant(6) : ''
  }

  const estimatedLp = useMemo(() => estimateMintedLp(reserves, amountA, amountB), [reserves, amountA, amountB])
  const steps = useMemo(() => getPairSteps(currencyA, currencyB, lpSymbol), [currencyA, currencyB, lpSymbol])

  const pending = activeStep !== null
  const hasAmount = amountA > 0n && amountB > 0n
  const insufficientA = Boolean(maxA && amountA > maxA.quotient)
  const insufficientB = Boolean(maxB && amountB > maxB.quotient)

  const addAndStake = useAddPairAndStake(target, onStake)

  const handleInput = (side: Side, value: string) => {
    setIndependentSide(side)
    setTypedValue(value)
    setErrorMessage(null)
  }

  const handleMax = (side: Side) => {
    const max = side === 'a' ? maxA : maxB
    if (max) handleInput(side, max.toExact())
  }

  const handleConfirm = async () => {
    if (!hasAmount) return
    setErrorMessage(null)
    setDoneSteps([])
    let current: PairStepId | null = null
    try {
      const staked = await addAndStake({ currencyA, currencyB, amountA, amountB }, (step) => {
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

  const stepState = (id: PairStepId): 'todo' | 'active' | 'done' =>
    doneSteps.includes(id) ? 'done' : activeStep === id ? 'active' : 'todo'

  const buttonLabel = () => {
    if (pending) return <Dots>{t('Confirming')}</Dots>
    if (routeState === ZapRouteState.LOADING || !reserves) return t('Checking pair')
    if (routeState === ZapRouteState.INVALID) return t('Adding liquidity unavailable')
    if (!hasAmount) return t('Enter an amount')
    if (insufficientA) return t('Insufficient %symbol% balance', { symbol: currencyA.symbol })
    if (insufficientB) return t('Insufficient %symbol% balance', { symbol: currencyB.symbol })
    return t('Add & stake')
  }

  const renderInput = (side: Side) => {
    const currency = side === 'a' ? currencyA : currencyB
    const balance = side === 'a' ? balanceA : balanceB
    const max = side === 'a' ? maxA : maxB
    return (
      <InputBox>
        <Flex justifyContent="space-between" alignItems="center" mb="4px">
          <Text fontSize="14px">{currency.symbol}</Text>
          <Text fontSize="14px" color="textSubtle">
            {t('Balance: %balance%', { balance: balance?.toSignificant(6) ?? '0' })}
          </Text>
        </Flex>
        <Flex alignItems="center">
          <NumericalInput
            className={`pair-amount-input-${side}`}
            value={displayValue(side)}
            onUserInput={(value) => handleInput(side, value)}
            disabled={pending}
          />
          {max && max.greaterThan(0) && (
            <Button scale="sm" variant="text" onClick={() => handleMax(side)} disabled={pending}>
              {t('Max')}
            </Button>
          )}
          <Flex alignItems="center" ml="8px">
            <CurrencyLogo currency={currency} size="20px" style={{ marginRight: '6px' }} />
            <Text bold>{currency.symbol}</Text>
          </Flex>
        </Flex>
      </InputBox>
    )
  }

  return (
    <Box maxWidth="420px">
      <Text fontSize="14px" color="textSubtle" mb="16px">
        {t(
          'Already hold %tokenA% and %tokenB%? Enter an amount of either one: the other is matched at the pair’s current ratio, added as liquidity, then staked.',
          { tokenA: currencyA.symbol, tokenB: currencyB.symbol },
        )}
      </Text>
      {renderInput('a')}
      <Text textAlign="center" bold my="4px">
        +
      </Text>
      {renderInput('b')}
      {wbnbSide && (
        <Flex justifyContent="flex-end" mt="4px">
          <Button
            scale="sm"
            variant="text"
            px="0"
            onClick={() => {
              setUseNative((previous) => !previous)
              setTypedValue('')
              setErrorMessage(null)
            }}
            disabled={pending}
          >
            {useNative ? t('Use WBNB instead') : t('Use BNB instead')}
          </Button>
        </Flex>
      )}

      {hasAmount && estimatedLp > 0n && (
        <Box mt="12px">
          <Text fontSize="14px" color="textSubtle">
            {t('You will stake about')}
          </Text>
          <Text fontSize="14px">
            {Number(formatUnits(estimatedLp, 18)).toLocaleString(undefined, { maximumFractionDigits: 6 })} {lpSymbol}
          </Text>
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
            {t('Adding liquidity stopped: %reason%. Anything not yet added or staked stays in your wallet.', {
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
            pending || routeState !== ZapRouteState.VALID || !reserves || !hasAmount || insufficientA || insufficientB
          }
        >
          {buttonLabel()}
        </Button>
      </Flex>
    </Box>
  )
}

export default PairPanel
