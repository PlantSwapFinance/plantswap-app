import React from 'react'
import TokenApr, { TokenAprProps } from 'components/PoolList/TokenApr'
import { Pool } from 'state/types'
import { getAprData } from '../helpers'

interface PoolAprProps extends Pick<TokenAprProps, 'bold' | 'showIcon'> {
  pool: Pool
}

const VAULT_PERFORMANCE_FEE = 0.0001

const PoolApr: React.FC<PoolAprProps> = ({ pool, ...props }) => {
  const { stakingToken, earningToken, earningTokenPrice, isFinished, isAutoVault } = pool
  const performanceFee = isAutoVault ? VAULT_PERFORMANCE_FEE : 0
  const { apr, roundingDecimals, compoundFrequency } = getAprData(pool, performanceFee)

  return (
    <TokenApr
      apr={apr}
      baseApr={pool.apr}
      isFinished={isFinished}
      isLoading={!apr}
      token={earningToken}
      tokenPrice={earningTokenPrice}
      buyToken={stakingToken}
      roundingDecimals={roundingDecimals}
      compoundFrequency={compoundFrequency}
      performanceFee={performanceFee}
      {...props}
    />
  )
}

export default PoolApr
