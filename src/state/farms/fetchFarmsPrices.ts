import BigNumber from 'bignumber.js'
import { BIG_ONE, BIG_ZERO } from 'utils/bigNumber'
import { filterFarmsByQuoteToken } from 'utils/farmsPriceHelpers'
import { Farm } from 'state/types'

const BUSD_BNB_PID = 28
const CAKE_BNB_PID = 29

/** The tokens whose price in USD does not depend on another farm. */
type BasePrices = Record<string, BigNumber>

const getBasePrices = (farms: Farm[]): BasePrices => {
  // Both farms may be missing or not read yet, which leaves their prices at 0.
  const busdInBnb = farms.find(({ pid }) => pid === BUSD_BNB_PID)?.tokenPriceVsQuote
  const cakeInBnb = farms.find(({ pid }) => pid === CAKE_BNB_PID)?.tokenPriceVsQuote
  const bnbPrice = busdInBnb ? BIG_ONE.div(busdInBnb) : BIG_ZERO
  return { BUSD: BIG_ONE, USDC: BIG_ONE, wBNB: bnbPrice, CAKE: bnbPrice.times(cakeInBnb ?? 0) }
}

const getQuoteTokenPrice = (farm: Farm, farms: Farm[], basePrices: BasePrices): BigNumber => {
  const basePrice = basePrices[farm.quoteToken.symbol]
  if (basePrice) return basePrice

  // Otherwise from a farm of the quote token that is itself quoted in one of the base tokens:
  // the PLANT garden gets the price of PLANT from the PLANT-BNB farm.
  const quoteTokenFarm = filterFarmsByQuoteToken(farms.filter(({ token }) => token.symbol === farm.quoteToken.symbol))
  const quoteTokenFarmPrice = basePrices[quoteTokenFarm?.quoteToken.symbol]
  return quoteTokenFarmPrice ? quoteTokenFarmPrice.times(quoteTokenFarm.tokenPriceVsQuote ?? 0) : BIG_ZERO
}

/** Adds the price in USD of both tokens to each farm. A price that cannot be worked out is 0. */
const fetchFarmsPrices = async (farms: Farm[]): Promise<Farm[]> => {
  const basePrices = getBasePrices(farms)

  return farms.map((farm) => {
    const quoteTokenPrice = getQuoteTokenPrice(farm, farms, basePrices)
    const tokenPrice = quoteTokenPrice.times(farm.tokenPriceVsQuote ?? 0)
    return {
      ...farm,
      token: { ...farm.token, busdPrice: tokenPrice.toJSON() },
      quoteToken: { ...farm.quoteToken, busdPrice: quoteTokenPrice.toJSON() },
    }
  })
}

export default fetchFarmsPrices
