import type { Pair } from '@pancakeswap/sdk'
import useBUSDPrice from 'hooks/useBUSDPrice'
import { getPricedToken } from './pondModel'

/** Value of what a pool holds in dollars, when a price is known. */
const usePoolUsd = (pair: Pair | null | undefined): number | undefined => {
  const pricedToken = getPricedToken(pair)
  const price = useBUSDPrice(pricedToken)
  return pair && pricedToken && price
    ? 2 * Number(pair.reserveOf(pricedToken).toExact()) * Number(price.toSignificant(6))
    : undefined
}

export default usePoolUsd
