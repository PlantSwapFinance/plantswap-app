import { useMemo, useState } from 'react'
import type { Currency } from '@pancakeswap/sdk'
import { CurrencyAmount } from '@pancakeswap/sdk'
import { formatUnits } from 'ethers'
import { Box, Button, Flex, Text } from '@plantswap/uikit'
import { Ether } from 'constants/ether'
import { useTranslation } from 'contexts/Localization'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import { tryParseAmount } from 'state/swap/hooks'
import { useCurrencyBalances } from 'state/wallet/hooks'
import { maxAmountSpend } from 'utils/maxAmountSpend'
import { CurrencyLogo } from 'components/Logo'
import AmountBox from './AmountBox'
import StakeFlowFooter from './StakeFlowFooter'
import useAddPairAndStake, { PairStepId, estimateMintedLp, getPairSteps, usePairReserves } from './useAddPairAndStake'
import useStakeFlow, { StakePanelProps } from './useStakeFlow'
import { isSameToken } from './useZapIntoLp'
import useZapRouteState, { ZapRouteState } from './useZapRouteState'
import { ZapTarget } from './useZapTarget'

interface PairPanelProps extends StakePanelProps {
  target: ZapTarget
}

type Side = 'a' | 'b'

/** Uniswap V2 `quote`: the amount of the other side that matches `amount` at the pair's ratio. */
const quote = (amount: bigint, reserveIn: bigint, reserveOut: bigint): bigint =>
  reserveIn > 0n ? (amount * reserveOut) / reserveIn : 0n

/**
 * Deposit flow for users who already hold both tokens of the pair: enter an amount of either token,
 * the other is filled in at the pair's current ratio, then liquidity is added and the LP is staked.
 */
const PairPanel = ({ target, lpSymbol, onStake, onDismiss, featureLabel }: PairPanelProps) => {
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()
  const { tokenA, tokenB } = target

  // Most wallets hold BNB rather than WBNB, so a WBNB side starts as BNB; the user can switch.
  const wbnbSide: Side | null = isSameToken(Ether, tokenA) ? 'a' : isSameToken(Ether, tokenB) ? 'b' : null
  const [useNative, setUseNative] = useState(true)
  const currencyA: Currency = wbnbSide === 'a' && useNative ? Ether : tokenA
  const currencyB: Currency = wbnbSide === 'b' && useNative ? Ether : tokenB

  const [independentSide, setIndependentSide] = useState<Side>('a')
  const [typedValue, setTypedValue] = useState('')
  const { run, getStepState, pending, stopReason, clearStopReason } = useStakeFlow<PairStepId>({
    lpSymbol,
    onDismiss,
    featureLabel,
  })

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

  const hasAmount = amountA > 0n && amountB > 0n
  const insufficientA = Boolean(maxA && amountA > maxA.quotient)
  const insufficientB = Boolean(maxB && amountB > maxB.quotient)

  const addAndStake = useAddPairAndStake(target, onStake)

  const handleInput = (side: Side, value: string) => {
    setIndependentSide(side)
    setTypedValue(value)
    clearStopReason()
  }

  const handleConfirm = () => {
    if (!hasAmount) return
    void run((onStepStart) => addAndStake({ currencyA, currencyB, amountA, amountB }, onStepStart))
  }

  const confirmLabel = () => {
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
    return (
      <AmountBox
        label={currency.symbol}
        inputClassName={`pair-amount-input-${side}`}
        value={displayValue(side)}
        onUserInput={(value) => handleInput(side, value)}
        balance={balance}
        max={side === 'a' ? maxA : maxB}
        disabled={pending}
      >
        <Flex alignItems="center" ml="8px">
          <CurrencyLogo currency={currency} size="20px" style={{ marginRight: '6px' }} />
          <Text bold>{currency.symbol}</Text>
        </Flex>
      </AmountBox>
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
              clearStopReason()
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

      <StakeFlowFooter
        steps={steps.map((step) => ({ ...step, state: getStepState(step.id) }))}
        lpSymbol={lpSymbol}
        routeState={routeState}
        error={
          stopReason &&
          t('Adding liquidity stopped: %reason%. Anything not yet added or staked stays in your wallet.', {
            reason: stopReason,
          })
        }
        pending={pending}
        onDismiss={onDismiss}
        onConfirm={handleConfirm}
        confirmDisabled={!reserves || !hasAmount || insufficientA || insufficientB}
        confirmLabel={confirmLabel()}
      />
    </Box>
  )
}

export default PairPanel
