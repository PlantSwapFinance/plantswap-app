import { useEffect, useState } from 'react'
import { formatUnits } from 'ethers'
import { abi as IUniswapV2Router02ABI } from '@uniswap/v2-periphery/build/IUniswapV2Router02.json'
import { abi as IUniswapV2PairABI } from '@uniswap/v2-core/build/IUniswapV2Pair.json'
import erc20ABI from 'config/abi/erc20.json'
import { ROUTER_ADDRESS } from 'config/constants'
import tokens from 'config/constants/tokens'
import { getAddress } from 'utils/addressHelpers'
import { multicallv2 } from 'utils/multicall'
import { pickBestQuote, RouteQuote } from 'utils/fundSplit'
import { NATIVE_TOKEN, TokenBalance } from './useWalletTokenBalances'

export const PLANT_ADDRESS = getAddress(tokens.plant.address)
export const WBNB_ADDRESS = getAddress(tokens.wbnb.address)
const BUSD_ADDRESS = getAddress(tokens.busd.address)
const CAKE_ADDRESS = getAddress(tokens.cake.address)

/** Tokens a route may go through when there is no direct pair. */
const PLANT_HUBS = [WBNB_ADDRESS, BUSD_ADDRESS, CAKE_ADDRESS]
const USD_HUBS = [WBNB_ADDRESS]

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

/** The router address for a token: BNB trades as WBNB. */
export const routerAddress = (token: TokenBalance) => (token.address === NATIVE_TOKEN ? WBNB_ADDRESS : token.address)

export const isPlant = (token: TokenBalance) => same(token.address, PLANT_ADDRESS)

/** The direct route, then one route through each hub token. */
const getRoutes = (from: string, to: string, hubs: string[]): string[][] => [
  [from, to],
  ...hubs.filter((hub) => !same(hub, from) && !same(hub, to)).map((hub) => [from, hub, to]),
]

interface QuoteRequest {
  key: string
  amountIn: bigint
  paths: string[][]
}

/** For each request, the route on the router that returns the most, or null when none does. */
const quoteBest = async (requests: QuoteRequest[]): Promise<Record<string, RouteQuote | null>> => {
  const calls = requests.flatMap((request) =>
    request.paths.map((path) => ({ address: ROUTER_ADDRESS, name: 'getAmountsOut', params: [request.amountIn, path] })),
  )
  if (calls.length === 0) return {}
  const res = await multicallv2(IUniswapV2Router02ABI, calls, { requireSuccess: false })
  let i = 0
  return Object.fromEntries(
    requests.map((request) => {
      const quotes = request.paths.map((path) => {
        const row = res[i++]
        if (!row) return null
        const amounts = row[0]
        return { path, amountOut: BigInt(amounts[amounts.length - 1].toString()) }
      })
      return [request.key, pickBestQuote(quotes)]
    }),
  )
}

/** The best route to buy PLANT with `amountIn` of the token. */
export const quotePlant = async (token: TokenBalance, amountIn: bigint): Promise<RouteQuote | null> => {
  const res = await quoteBest([
    { key: token.address, amountIn, paths: getRoutes(routerAddress(token), PLANT_ADDRESS, PLANT_HUBS) },
  ])
  return res[token.address] ?? null
}

/** How much PLANT each token's balance buys, for every token but PLANT, BNB and LP tokens. Only fetched when `enabled`. */
export const usePlantQuotes = (balances: TokenBalance[], enabled: boolean) => {
  const [quotes, setQuotes] = useState<Record<string, RouteQuote | null>>({})

  useEffect(() => {
    if (!enabled) return undefined
    let cancelled = false
    // Quotes are per wallet: the previous balances' quotes must not show next to these balances.
    setQuotes({})
    const requests = balances
      .filter((token) => !isPlant(token) && !token.isLp && token.address !== NATIVE_TOKEN && token.balance > 0n)
      .map((token) => ({
        key: token.address,
        amountIn: token.balance,
        paths: getRoutes(routerAddress(token), PLANT_ADDRESS, PLANT_HUBS),
      }))
    quoteBest(requests)
      .then((res) => {
        if (!cancelled) setQuotes(res)
      })
      .catch((e) => console.error('Failed to quote PLANT routes', e))
    return () => {
      cancelled = true
    }
  }, [balances, enabled])

  return quotes
}

/** Each held token's value in USD, priced in BUSD on the router. LP tokens are valued from their pair's reserves. */
export const useUsdValues = (balances: TokenBalance[]) => {
  const [values, setValues] = useState<Record<string, number>>({})
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    let cancelled = false
    // Prices are per wallet: the previous balances' values must not show next to these balances.
    setValues({})
    setLoaded(false)
    const load = async () => {
      // Break each LP balance down into the two tokens it is a claim on.
      const lps = balances.filter((token) => token.isLp)
      const pairRes = await multicallv2(
        IUniswapV2PairABI,
        lps.flatMap((lp) =>
          ['token0', 'token1', 'getReserves', 'totalSupply'].map((name) => ({ address: lp.address, name })),
        ),
        { requireSuccess: false },
      )
      const lpParts = lps.map((lp, i) => {
        const [token0, token1, reserves, supply] = pairRes.slice(i * 4, i * 4 + 4)
        if (!token0 || !token1 || !reserves || !supply || BigInt(supply[0].toString()) === 0n) return null
        const totalSupply = BigInt(supply[0].toString())
        return [
          { address: token0[0] as string, amount: (lp.balance * BigInt(reserves[0].toString())) / totalSupply },
          { address: token1[0] as string, amount: (lp.balance * BigInt(reserves[1].toString())) / totalSupply },
        ]
      })

      // Price one unit of every token involved.
      const decimals = new Map<string, number>()
      balances.filter((token) => !token.isLp).forEach((token) => decimals.set(routerAddress(token), token.decimals))
      const underlying = Array.from(
        new Set(lpParts.flatMap((parts) => parts?.map((part) => part.address) ?? [])),
      ).filter((address) => !decimals.has(address))
      if (underlying.length) {
        const decimalsRes = await multicallv2(
          erc20ABI,
          underlying.map((address) => ({ address, name: 'decimals' })),
          { requireSuccess: false },
        )
        underlying.forEach((address, i) => decimals.set(address, decimalsRes[i] ? Number(decimalsRes[i][0]) : 18))
      }
      const priced = Array.from(decimals.keys()).filter((address) => !same(address, BUSD_ADDRESS))
      const quotes = await quoteBest(
        priced.map((address) => ({
          key: address,
          amountIn: 10n ** BigInt(decimals.get(address)),
          paths: getRoutes(address, BUSD_ADDRESS, USD_HUBS),
        })),
      )
      const priceOf = (address: string) => {
        if (same(address, BUSD_ADDRESS)) return 1
        const quote = quotes[address]
        return quote ? Number(formatUnits(quote.amountOut, 18)) : undefined
      }
      const valueOf = (address: string, amount: bigint) => {
        const price = priceOf(address)
        return price === undefined ? undefined : price * Number(formatUnits(amount, decimals.get(address) ?? 18))
      }

      const result: Record<string, number> = {}
      balances.forEach((token) => {
        if (!token.isLp) {
          const value = valueOf(routerAddress(token), token.balance)
          if (value !== undefined) result[token.address] = value
        }
      })
      lps.forEach((lp, i) => {
        const parts = lpParts[i]
        const partValues = parts?.map((part) => valueOf(part.address, part.amount))
        if (partValues?.every((value) => value !== undefined)) {
          result[lp.address] = partValues.reduce((sum, value) => sum + value, 0)
        }
      })
      if (!cancelled) {
        setValues(result)
        setLoaded(true)
      }
    }
    load().catch((e) => console.error('Failed to price fund wallet tokens', e))
    return () => {
      cancelled = true
    }
  }, [balances])

  /** `loaded` is false while the prices of the current balances are being fetched. */
  return { values, loaded }
}
