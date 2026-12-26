import { useMemo } from 'react'
import { Token } from '@pancakeswap/sdk'
import { isAddress } from '../../utils'

export function filterTokens(tokens: Token[], search: string): Token[] {
  if (search.length === 0) return tokens

  const searchingAddress = isAddress(search)

  if (searchingAddress) {
    return tokens.filter((token) => token.address === searchingAddress)
  }

  const lowerSearchParts = search
    .toLowerCase()
    .split(/\s+/)
    .filter((s) => s.length > 0)

  if (lowerSearchParts.length === 0) {
    return tokens
  }

  const matchesSearch = (s: string): boolean => {
    const sParts = s
      .toLowerCase()
      .split(/\s+/)
      .filter((s_) => s_.length > 0)

    return lowerSearchParts.every((p) => p.length === 0 || sParts.some((sp) => sp.startsWith(p) || sp.endsWith(p)))
  }

  return tokens.filter((token) => {
    const { symbol, name } = token
    return (symbol && matchesSearch(symbol)) || (name && matchesSearch(name))
  })
}

/** Exact symbol matches first, then symbols that start with the search, then the rest. */
export function sortTokensByQuery(tokens: Token[], searchQuery: string): Token[] {
  const words = searchQuery
    .toLowerCase()
    .split(/\s+/)
    .filter((s) => s.length > 0)

  if (words.length > 1) return tokens

  const exactMatches: Token[] = []
  const symbolSubstrings: Token[] = []
  const rest: Token[] = []

  tokens.forEach((token) => {
    const symbol = token.symbol?.toLowerCase()
    if (symbol === words[0]) exactMatches.push(token)
    else if (symbol?.startsWith(words[0] ?? '')) symbolSubstrings.push(token)
    else rest.push(token)
  })

  return [...exactMatches, ...symbolSubstrings, ...rest]
}

export function useSortedTokensByQuery(tokens: Token[] | undefined, searchQuery: string): Token[] {
  return useMemo(() => (tokens ? sortTokensByQuery(tokens, searchQuery) : []), [tokens, searchQuery])
}
