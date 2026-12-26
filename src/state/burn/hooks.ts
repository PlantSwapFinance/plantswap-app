import type { Currency, Token } from '@pancakeswap/sdk'
import { CurrencyAmount, Pair, Percent } from '@pancakeswap/sdk'
import { useCallback } from 'react'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import { wrappedCurrency } from 'utils/wrappedCurrency'
import { usePair } from 'hooks/usePairs'
import useTotalSupply from 'hooks/useTotalSupply'

import { tryParseAmount } from '../swap/hooks'
import { useTokenBalances } from '../wallet/hooks'
import { BurnState, Field, typeInput, useBurnStore } from './store'

export function useBurnState(): BurnState {
  return useBurnStore()
}

export function useDerivedBurnInfo(
  currencyA: Currency | undefined,
  currencyB: Currency | undefined,
): {
  pair?: Pair | null
  parsedAmounts: {
    [Field.LIQUIDITY_PERCENT]: Percent
    [Field.LIQUIDITY]?: CurrencyAmount<Token>
    [Field.CURRENCY_A]?: CurrencyAmount<Token>
    [Field.CURRENCY_B]?: CurrencyAmount<Token>
  }
  error?: string
} {
  const { account, chainId } = useActiveWeb3React()

  const { independentField, typedValue } = useBurnState()

  // pair + totalsupply
  const [, pair] = usePair(currencyA, currencyB)

  // balances
  const relevantTokenBalances = useTokenBalances(account ?? undefined, [pair?.liquidityToken])
  const userLiquidity: undefined | CurrencyAmount<Token> = relevantTokenBalances?.[pair?.liquidityToken?.address ?? '']

  const [tokenA, tokenB] = [wrappedCurrency(currencyA, chainId), wrappedCurrency(currencyB, chainId)]
  const tokens = {
    [Field.CURRENCY_A]: tokenA,
    [Field.CURRENCY_B]: tokenB,
    [Field.LIQUIDITY]: pair?.liquidityToken,
  }

  // liquidity values
  const totalSupply = useTotalSupply(pair?.liquidityToken)
  // totalSupply can be behind the balance for a moment, as they are read apart
  const getLiquidityValue = (token: Token | undefined): CurrencyAmount<Token> | undefined =>
    pair && totalSupply && userLiquidity && token && totalSupply.quotient >= userLiquidity.quotient
      ? pair.getLiquidityValue(token, totalSupply, userLiquidity, false)
      : undefined
  const liquidityValueA = getLiquidityValue(tokenA)
  const liquidityValueB = getLiquidityValue(tokenB)
  const liquidityValues: { [Field.CURRENCY_A]?: CurrencyAmount<Token>; [Field.CURRENCY_B]?: CurrencyAmount<Token> } = {
    [Field.CURRENCY_A]: liquidityValueA,
    [Field.CURRENCY_B]: liquidityValueB,
  }

  let percentToRemove: Percent = new Percent('0', '100')
  // user specified a %
  if (independentField === Field.LIQUIDITY_PERCENT) {
    percentToRemove = new Percent(typedValue, '100')
  }
  // user specified a specific amount of liquidity tokens
  else if (independentField === Field.LIQUIDITY) {
    if (pair?.liquidityToken) {
      const independentAmount = tryParseAmount(typedValue, pair.liquidityToken)
      if (independentAmount && userLiquidity && !independentAmount.greaterThan(userLiquidity)) {
        percentToRemove = new Percent(independentAmount.quotient, userLiquidity.quotient)
      }
    }
  }
  // user specified a specific amount of token a or b
  else if (tokens[independentField]) {
    const independentAmount = tryParseAmount(typedValue, tokens[independentField])
    const liquidityValue = liquidityValues[independentField]
    if (independentAmount && liquidityValue && !independentAmount.greaterThan(liquidityValue)) {
      percentToRemove = new Percent(independentAmount.quotient, liquidityValue.quotient)
    }
  }

  // A wallet with no LP tokens has nothing to remove, whatever share of them is asked for.
  const isRemoving = Boolean(userLiquidity?.greaterThan('0')) && percentToRemove.greaterThan('0')

  const getShare = (amount: CurrencyAmount<Token> | undefined): CurrencyAmount<Token> | undefined =>
    amount && isRemoving
      ? CurrencyAmount.fromRawAmount(amount.currency, percentToRemove.multiply(amount.quotient).quotient)
      : undefined

  const parsedAmounts = {
    [Field.LIQUIDITY_PERCENT]: percentToRemove,
    [Field.LIQUIDITY]: getShare(userLiquidity),
    [Field.CURRENCY_A]: getShare(liquidityValueA),
    [Field.CURRENCY_B]: getShare(liquidityValueB),
  }

  let error: string | undefined
  if (!account) {
    error = 'Connect Wallet'
  }

  if (!parsedAmounts[Field.LIQUIDITY] || !parsedAmounts[Field.CURRENCY_A] || !parsedAmounts[Field.CURRENCY_B]) {
    error = error ?? 'Enter an amount'
  }

  return { pair, parsedAmounts, error }
}

export function useBurnActionHandlers(): {
  onUserInput: (field: Field, typedValue: string) => void
} {
  const onUserInput = useCallback((field: Field, typedValue: string) => {
    typeInput({ field, typedValue })
  }, [])

  return {
    onUserInput,
  }
}
