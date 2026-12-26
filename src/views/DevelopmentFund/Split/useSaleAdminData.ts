import useLoader from 'hooks/useLoader'
import { getBep20Contract, getFixedPriceSaleContract } from 'utils/contractHelpers'
import { isFixedPriceSaleConfigured } from 'views/Foundation/Buy/useFixedPriceSale'
import { shortAddress } from './format'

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

const loadSaleAdminData = async (): Promise<SaleAdminData> => {
  if (!isFixedPriceSaleConfigured()) throw new Error('The fixed price sale has no address on this chain')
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
        .catch(() => shortAddress(address)),
    ),
  )
  return {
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
  }
}

/** Reads the fixed price sale's settings, and rereads them on `reload`. */
const useSaleAdminData = () => useLoader(loadSaleAdminData)

export default useSaleAdminData
