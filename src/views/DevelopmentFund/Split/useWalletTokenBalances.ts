import { useEffect, useMemo, useState } from 'react'
import erc20ABI from 'config/abi/erc20.json'
import tokens from 'config/constants/tokens'
import farms from 'config/constants/farms'
import { Token } from 'config/constants/types'
import { getAddress } from 'utils/addressHelpers'
import { multicallv2 } from 'utils/multicall'
import { isAddress } from 'utils'
import { simpleRpcProvider } from 'utils/providers'
import { shortAddress } from './format'

/** Stands in for a token address for the chain's native coin (BNB), which has no contract. */
export const NATIVE_TOKEN = 'BNB'

export interface KnownToken {
  address: string
  symbol: string
  decimals: number
  /** Token addresses to draw the icon from: one for a token, two for an LP pair, none for BNB. */
  logos: string[]
  /** A liquidity pool token, which cannot be swapped or priced as a plain token. */
  isLp?: boolean
}

export interface TokenBalance extends KnownToken {
  balance: bigint
}

const CHUNK_SIZE = 100

/** The last result for one wallet: its balances, or why they could not be loaded. */
interface WalletEntry {
  balances: TokenBalance[]
  error: Error | null
}

const NO_BALANCES: TokenBalance[] = []

/**
 * Every token the fund wallets can collect: the listed tokens plus the farm and garden
 * staking tokens, since garden deposit fees are paid in the staked token (LP tokens included).
 */
const getKnownTokens = (): KnownToken[] => {
  const byAddress = new Map<string, KnownToken>()
  const add = (address: string | undefined, symbol: string, decimals = 18, logos?: string[]) => {
    const checksummed = address && isAddress(address)
    if (checksummed && !byAddress.has(checksummed.toLowerCase())) {
      byAddress.set(checksummed.toLowerCase(), {
        address: checksummed,
        symbol,
        decimals,
        logos: logos ?? [checksummed],
        isLp: Boolean(logos && logos.length > 1),
      })
    }
  }
  Object.values(tokens as Record<string, Token>).forEach((token) => {
    if (token.address) add(getAddress(token.address), token.symbol, token.decimals)
  })
  farms.forEach((farm) => {
    const logos =
      farm.isTokenOnly || !farm.token.address || !farm.quoteToken.address
        ? undefined
        : [getAddress(farm.token.address), getAddress(farm.quoteToken.address)]
    add(getAddress(farm.lpAddresses), farm.lpSymbol, farm.isTokenOnly ? farm.token.decimals : 18, logos)
  })
  return Array.from(byAddress.values())
}

const chunk = <T>(items: T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size))

const fetchCustomTokens = async (addresses: string[]): Promise<KnownToken[]> => {
  if (addresses.length === 0) return []
  const calls = addresses.flatMap((address) => [
    { address, name: 'symbol' },
    { address, name: 'decimals' },
  ])
  const res = await multicallv2(erc20ABI, calls, { requireSuccess: false })
  return addresses.map((address, i) => ({
    address,
    symbol: res[i * 2]?.[0] ?? shortAddress(address),
    decimals: res[i * 2 + 1] ? Number(res[i * 2 + 1][0]) : 18,
    logos: [address],
  }))
}

/**
 * Non-zero BNB and ERC20 balances held by `wallet`, across the known tokens and any extra
 * token addresses. Refetches whenever `refreshKey` changes. Each wallet keeps its own result, so
 * switching wallets never shows the balances of the previous one.
 */
const useWalletTokenBalances = (wallet: string, extraTokenAddresses: string[], refreshKey: number) => {
  const knownTokens = useMemo(getKnownTokens, [])
  const [entries, setEntries] = useState<Record<string, WalletEntry>>({})
  const extraKey = extraTokenAddresses.join(',')
  const walletKey = wallet.toLowerCase()

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      try {
        const known = new Set(knownTokens.map((token) => token.address.toLowerCase()))
        const custom = await fetchCustomTokens(
          extraTokenAddresses.filter((address) => !known.has(address.toLowerCase())),
        )
        const candidates = [...knownTokens, ...custom]
        const [nativeBalance, ...results] = await Promise.all([
          simpleRpcProvider.getBalance(wallet),
          ...chunk(candidates, CHUNK_SIZE).map((part) =>
            multicallv2(
              erc20ABI,
              part.map((token) => ({ address: token.address, name: 'balanceOf', params: [wallet] })),
              { requireSuccess: false },
            ),
          ),
        ])
        const flat = (results as unknown[][]).flat()
        const tokenBalances = candidates
          .map((token, i) => ({ ...token, balance: flat[i] ? BigInt(flat[i][0].toString()) : 0n }))
          .filter((token) => token.balance > 0n)
          .sort((a, b) => a.symbol.localeCompare(b.symbol))
        const native: TokenBalance = {
          address: NATIVE_TOKEN,
          symbol: 'BNB',
          decimals: 18,
          logos: [],
          balance: BigInt(nativeBalance.toString()),
        }
        const held = native.balance > 0n ? [native, ...tokenBalances] : tokenBalances
        if (!cancelled) setEntries((prev) => ({ ...prev, [walletKey]: { balances: held, error: null } }))
      } catch (e) {
        console.error('Failed to fetch fund wallet balances', e)
        const failure = e instanceof Error ? e : new Error(String(e))
        // Keep the last balances this wallet showed, if any, next to the error.
        if (!cancelled) {
          setEntries((prev) => ({
            ...prev,
            [walletKey]: { balances: prev[walletKey]?.balances ?? NO_BALANCES, error: failure },
          }))
        }
      }
    }
    load()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wallet, extraKey, refreshKey, knownTokens])

  const entry = entries[walletKey]
  // Until this wallet has a result, nothing is shown in its place: another wallet's balances never are.
  return { balances: entry?.balances ?? NO_BALANCES, isLoading: !entry, error: entry?.error ?? null }
}

export default useWalletTokenBalances
