import { useEffect, useState } from 'react'
import { getBep20Contract, getFixedPriceSaleContract } from 'utils/contractHelpers'
import { isFixedPriceSaleConfigured } from 'views/Foundation/Buy/useFixedPriceSale'

export interface SalePaymentToken {
  address: string
  symbol: string
  enabled: boolean
}

/** Every setting of the fixed price sale its owner can change, raw (18-decimal USD prices, 18-decimal PLANT). */
export interface SaleAdminData {
  owner: string
  pendingOwner: string
  saleToken: string
  paused: boolean
  saleOpen: boolean
  price: bigint
  minPrice: bigint
  maxPriceIncreaseBps: bigint
  priceIncreaseCooldown: bigint
  lastPriceIncrease: bigint
  maxPerPurchase: bigint
  maxPerWallet: bigint
  saleCap: bigint
  totalSold: bigint
  tokensRemaining: bigint
  startTime: bigint
  endTime: bigint
  defaultPaymentToken: string
  paymentTokens: SalePaymentToken[]
  payees: { account: string; bps: number }[]
}

/** Reads the fixed price sale's settings; refetches whenever `refreshKey` changes. */
const useSaleAdminData = (refreshKey: number) => {
  const [data, setData] = useState<SaleAdminData | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (!isFixedPriceSaleConfigured()) return undefined
    let cancelled = false
    const load = async () => {
      const sale = getFixedPriceSaleContract()
      const [
        owner,
        pendingOwner,
        saleToken,
        paused,
        saleOpen,
        price,
        minPrice,
        maxPriceIncreaseBps,
        priceIncreaseCooldown,
        lastPriceIncrease,
        maxPerPurchase,
        maxPerWallet,
        saleCap,
        totalSold,
        tokensRemaining,
        startTime,
        endTime,
        defaultPaymentToken,
        [tokens, enabled],
        [payeeAccounts, payeeBps],
      ] = await Promise.all([
        sale.owner(),
        sale.pendingOwner(),
        sale.saleToken(),
        sale.paused(),
        sale.saleOpen(),
        sale.price(),
        sale.minPrice(),
        sale.maxPriceIncreaseBps(),
        sale.priceIncreaseCooldown(),
        sale.lastPriceIncrease(),
        sale.maxPerPurchase(),
        sale.maxPerWallet(),
        sale.saleCap(),
        sale.totalSold(),
        sale.tokensRemaining(),
        sale.startTime(),
        sale.endTime(),
        sale.paymentToken(),
        sale.paymentTokens(),
        sale.payees(),
      ])
      const symbols = await Promise.all(
        (tokens as string[]).map((address) =>
          getBep20Contract(address)
            .symbol()
            .catch(() => `${address.slice(0, 6)}…`),
        ),
      )
      if (cancelled) return
      setData({
        owner,
        pendingOwner,
        saleToken,
        paused,
        saleOpen,
        price,
        minPrice,
        maxPriceIncreaseBps,
        priceIncreaseCooldown,
        lastPriceIncrease,
        maxPerPurchase,
        maxPerWallet,
        saleCap,
        totalSold,
        tokensRemaining,
        startTime,
        endTime,
        defaultPaymentToken,
        paymentTokens: (tokens as string[]).map((address, i) => ({
          address,
          symbol: symbols[i],
          enabled: Boolean(enabled[i]),
        })),
        payees: (payeeAccounts as string[]).map((account, i) => ({ account, bps: Number(payeeBps[i]) })),
      })
      setError(false)
    }
    load().catch((e) => {
      console.error('Failed to read the fixed price sale', e)
      if (!cancelled) setError(true)
    })
    return () => {
      cancelled = true
    }
  }, [refreshKey])

  return { data, error }
}

export default useSaleAdminData
