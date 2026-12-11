import { useCallback, useEffect, useState } from 'react'
import { formatUnits } from 'ethers'
import { getBep20Contract, getFixedPriceSaleContract } from 'utils/contractHelpers'
import { getFixedPriceSaleAddress } from 'utils/addressHelpers'
import useRefresh from 'hooks/useRefresh'

/** Wallet balance (raw units) of the stablecoin the buyer picked; undefined until fetched or without a wallet. */
export const usePaymentBalance = (token?: string, account?: string | null): bigint | undefined => {
  const [balance, setBalance] = useState<bigint | undefined>()
  const { fastRefresh } = useRefresh()

  useEffect(() => {
    setBalance(undefined)
  }, [token, account])

  useEffect(() => {
    if (!token || !account) return undefined
    let cancelled = false
    getBep20Contract(token)
      .balanceOf(account)
      .then((b: bigint) => !cancelled && setBalance(b))
      .catch((e: unknown) => console.error(e))
    return () => {
      cancelled = true
    }
  }, [token, account, fastRefresh])

  return balance
}

/** price() is quoted in USD with 18 decimals, whatever stablecoin the buyer pays with. */
const PRICE_DECIMALS = 18

export interface PaymentTokenOption {
  address: string
  symbol: string
  decimals: number
  /** Listed tokens can be disabled by the owner: they are shown but cannot be used */
  enabled: boolean
}

export interface SalePayee {
  account: string
  /** Share of every payment, in basis points (10000 = 100%) */
  bps: number
}

export interface FixedPriceSaleData {
  saleToken: string
  saleSymbol: string
  /** Stablecoin preselected by the contract (its default payment token) */
  defaultPaymentToken: string
  paymentTokens: PaymentTokenOption[]
  payees: SalePayee[]
  /** USD paid per 1 whole sale token */
  price: number
  rawPrice: bigint
  tokensRemaining: number
  maxPerPurchase: number
  /** Sale tokens the connected wallet can still buy, undefined when there is no wallet limit or no wallet */
  remainingForWallet?: number
  saleOpen: boolean
}

/** The sale contract is only usable once its address is configured for the current chain. */
export const isFixedPriceSaleConfigured = () => Boolean(getFixedPriceSaleAddress())

/**
 * Reads the foundation fixed price sale (price, accepted stablecoins, payees, stock, limits) from the contract.
 * `quoteIn(token, amount)` returns the exact cost, so the UI never re-implements rounding.
 */
const useFixedPriceSaleData = (account?: string | null) => {
  const [data, setData] = useState<FixedPriceSaleData | null>(null)
  const { fastRefresh } = useRefresh()

  useEffect(() => {
    if (!isFixedPriceSaleConfigured()) return undefined
    let cancelled = false
    const fetchData = async () => {
      try {
        const sale = getFixedPriceSaleContract()
        const [
          saleToken,
          defaultPaymentToken,
          [tokens, enabled],
          [payeeAccounts, payeeBps],
          rawPrice,
          remaining,
          maxPerPurchase,
          maxPerWallet,
          saleOpen,
        ] = await Promise.all([
          sale.saleToken(),
          sale.paymentToken(),
          sale.paymentTokens(),
          sale.payees(),
          sale.price(),
          sale.tokensRemaining(),
          sale.maxPerPurchase(),
          sale.maxPerWallet(),
          sale.saleOpen(),
        ])
        const saleErc20 = getBep20Contract(saleToken)
        const [saleSymbol, saleDecimals, walletLeft, paymentTokens] = await Promise.all([
          saleErc20.symbol(),
          saleErc20.decimals(),
          account && maxPerWallet > 0n ? sale.remainingForWallet(account) : Promise.resolve(undefined),
          Promise.all(
            (tokens as string[]).map(async (address, i) => {
              const erc20 = getBep20Contract(address)
              const [symbol, decimals] = await Promise.all([erc20.symbol(), erc20.decimals()])
              return { address, symbol, decimals: Number(decimals), enabled: Boolean(enabled[i]) }
            }),
          ),
        ])
        if (cancelled) return
        setData({
          saleToken,
          saleSymbol,
          defaultPaymentToken,
          paymentTokens,
          payees: (payeeAccounts as string[]).map((a, i) => ({ account: a, bps: Number(payeeBps[i]) })),
          rawPrice,
          price: Number(formatUnits(rawPrice, PRICE_DECIMALS)),
          tokensRemaining: Number(formatUnits(remaining, saleDecimals)),
          // 0 means "no per-purchase limit"
          maxPerPurchase: Number(formatUnits(maxPerPurchase, saleDecimals)),
          remainingForWallet: walletLeft !== undefined ? Number(formatUnits(walletLeft, saleDecimals)) : undefined,
          saleOpen,
        })
      } catch (e) {
        console.error(e)
      }
    }
    fetchData()
    return () => {
      cancelled = true
    }
  }, [fastRefresh, account])

  return data
}

export const useQuoteIn = () =>
  useCallback(
    async (paymentToken: string, tokenAmount: bigint): Promise<bigint> =>
      getFixedPriceSaleContract().quoteIn(paymentToken, tokenAmount),
    [],
  )

export default useFixedPriceSaleData
