import { useMemo } from 'react'
import { ChainId, Token } from '@pancakeswap/sdk'
import { Address, Token as ConfigToken } from 'config/constants/types'
import { getAddress } from 'utils/addressHelpers'

/**
 * The LP pair a deposit modal can zap into: the pool's LP token and the two tokens it is made of.
 */
export interface ZapTarget {
  lpAddress: string
  tokenA: Token
  tokenB: Token
}

interface ZapPoolConfig {
  isTokenOnly?: boolean
  lpAddresses: Address
  token: ConfigToken
  quoteToken: ConfigToken
}

const toSdkToken = (token: ConfigToken, chainId: number): Token | undefined => {
  if (!token?.address) return undefined
  return new Token(
    chainId,
    getAddress(token.address) as `0x${string}`,
    token.decimals ?? 18,
    token.symbol,
    token.symbol,
  )
}

/**
 * Builds the zap target for an LP pool (Farms and LP Gardens). Single-token pools return `undefined`,
 * since there is no pair to convert into.
 */
const useZapTarget = (pool?: ZapPoolConfig): ZapTarget | undefined => {
  const isTokenOnly = pool?.isTokenOnly
  const lpAddresses = pool?.lpAddresses
  const token = pool?.token
  const quoteToken = pool?.quoteToken

  return useMemo(() => {
    if (!lpAddresses || !token || !quoteToken || isTokenOnly) return undefined
    const chainId = Number(import.meta.env.REACT_APP_CHAIN_ID) || ChainId.BSC
    const tokenA = toSdkToken(token, chainId)
    const tokenB = toSdkToken(quoteToken, chainId)
    if (!tokenA || !tokenB || tokenA.equals(tokenB)) return undefined
    return { lpAddress: getAddress(lpAddresses), tokenA, tokenB }
  }, [isTokenOnly, lpAddresses, token, quoteToken])
}

export default useZapTarget
