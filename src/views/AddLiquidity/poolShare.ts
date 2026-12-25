import type { Currency, Percent, Price } from '@pancakeswap/sdk'
import { ONE_BIPS } from 'config/constants'

interface PoolShare {
  noLiquidity?: boolean
  price?: Price<Currency, Currency>
  poolTokenPercentage?: Percent
}

/** The share of the pool a deposit gives, as a part of 1. The first provider has all of it. */
export const getPoolShare = ({ noLiquidity, price, poolTokenPercentage }: PoolShare): number => {
  if (noLiquidity) return price ? 1 : 0
  return poolTokenPercentage ? Number(poolTokenPercentage.numerator) / Number(poolTokenPercentage.denominator) : 0
}

export const formatPoolShare = ({ noLiquidity, price, poolTokenPercentage }: PoolShare): string => {
  if (noLiquidity && price) return '100%'
  return `${poolTokenPercentage?.lessThan(ONE_BIPS) ? '<0.01' : (poolTokenPercentage?.toFixed(2) ?? '0')}%`
}
