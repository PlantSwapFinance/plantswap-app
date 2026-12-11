import { useCallback, useEffect, useState } from 'react'
import { formatUnits } from 'ethers'
import { getBep20Contract, getFixedPriceSaleContract } from 'utils/contractHelpers'
import { getFixedPriceSaleAddress } from 'utils/addressHelpers'
import useRefresh from 'hooks/useRefresh'

export interface FixedPriceSaleData {
  saleToken: string
  paymentToken: string
  saleSymbol: string
  paymentSymbol: string
  paymentDecimals: number
  /** Payment token paid per 1 whole sale token */
  price: number
  rawPrice: bigint
  tokensRemaining: number
  maxPerPurchase: number
  saleOpen: boolean
}

/** The sale contract is only usable once its address is configured for the current chain. */
export const isFixedPriceSaleConfigured = () => Boolean(getFixedPriceSaleAddress())

/**
 * Reads the foundation fixed price sale (price, remaining stock, limits) from the contract.
 * `quote(amount)` returns the exact payment token cost, so the UI never re-implements rounding.
 */
const useFixedPriceSaleData = () => {
  const [data, setData] = useState<FixedPriceSaleData | null>(null)
  const { fastRefresh } = useRefresh()

  useEffect(() => {
    if (!isFixedPriceSaleConfigured()) return
    let cancelled = false
    const fetchData = async () => {
      try {
        const sale = getFixedPriceSaleContract()
        const [saleToken, paymentToken, rawPrice, remaining, maxPerPurchase, saleOpen] = await Promise.all([
          sale.saleToken(),
          sale.paymentToken(),
          sale.price(),
          sale.tokensRemaining(),
          sale.maxPerPurchase(),
          sale.saleOpen(),
        ])
        const saleErc20 = getBep20Contract(saleToken)
        const payErc20 = getBep20Contract(paymentToken)
        const [saleSymbol, paymentSymbol, saleDecimals, paymentDecimals] = await Promise.all([
          saleErc20.symbol(),
          payErc20.symbol(),
          saleErc20.decimals(),
          payErc20.decimals(),
        ])
        if (cancelled) return
        setData({
          saleToken,
          paymentToken,
          saleSymbol,
          paymentSymbol,
          paymentDecimals: Number(paymentDecimals),
          rawPrice,
          price: Number(formatUnits(rawPrice, paymentDecimals)),
          tokensRemaining: Number(formatUnits(remaining, saleDecimals)),
          // 0 means "no per-purchase limit"
          maxPerPurchase: Number(formatUnits(maxPerPurchase, saleDecimals)),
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
  }, [fastRefresh])

  return data
}

export const useQuote = () =>
  useCallback(async (tokenAmount: bigint): Promise<bigint> => getFixedPriceSaleContract().quote(tokenAmount), [])

export default useFixedPriceSaleData
