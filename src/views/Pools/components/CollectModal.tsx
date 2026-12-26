import React from 'react'
import { PoolCategory } from 'config/constants/types'
import HarvestModal from 'components/PoolList/HarvestModal'
import { Pool } from 'state/types'
import { getPoolEarnings } from '../helpers'
import useHarvestPool from '../hooks/useHarvestPool'
import useStakePool from '../hooks/useStakePool'

interface CollectModalProps {
  pool: Pool
  onDismiss?: () => void
}

const CollectModal: React.FC<CollectModalProps> = ({ pool, onDismiss }) => {
  const { sousId, earningToken, poolCategory } = pool
  const isBnbPool = poolCategory === PoolCategory.BINANCE
  const { onReward } = useHarvestPool(sousId, isBnbPool)
  const { onStake } = useStakePool(sousId, isBnbPool)
  const { fullBalance, formattedBalance, dollarValue } = getPoolEarnings(pool)

  return (
    <HarvestModal
      token={earningToken}
      formattedBalance={formattedBalance}
      fullBalance={fullBalance}
      earningsDollarValue={dollarValue}
      onHarvest={onReward}
      onCompound={sousId === 0 ? () => onStake(fullBalance, earningToken.decimals) : undefined}
      onDismiss={onDismiss}
    />
  )
}

export default CollectModal
