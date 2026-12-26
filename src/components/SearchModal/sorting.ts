import type { Currency, CurrencyAmount, Token } from '@pancakeswap/sdk'
import { useMemo } from 'react'
import { useAllTokenBalances } from '../../state/wallet/hooks'

type TokenComparator = (tokenA: Token, tokenB: Token) => number

// compare two token amounts with highest one coming first
function balanceComparator(balanceA?: CurrencyAmount<Currency>, balanceB?: CurrencyAmount<Currency>) {
  if (balanceA && balanceB) {
    return balanceA.greaterThan(balanceB) ? -1 : balanceA.equalTo(balanceB) ? 0 : 1
  }
  if (balanceA && balanceA.greaterThan('0')) {
    return -1
  }
  if (balanceB && balanceB.greaterThan('0')) {
    return 1
  }
  return 0
}

/** Highest balance first, then by symbol, with tokens that have none at the end. */
export function getTokenComparator(balances: {
  [tokenAddress: string]: CurrencyAmount<Currency> | undefined
}): TokenComparator {
  return function sortTokens(tokenA, tokenB) {
    const balanceComp = balanceComparator(balances[tokenA.address], balances[tokenB.address])
    if (balanceComp !== 0) return balanceComp

    const [symbolA, symbolB] = [tokenA.symbol?.toLowerCase(), tokenB.symbol?.toLowerCase()]
    if (symbolA === symbolB) return 0
    if (!symbolA) return 1
    if (!symbolB) return -1
    return symbolA < symbolB ? -1 : 1
  }
}

function useTokenComparator(): TokenComparator {
  const balances = useAllTokenBalances()
  return useMemo(() => getTokenComparator(balances ?? {}), [balances])
}

export default useTokenComparator
