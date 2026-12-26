import React from 'react'
import { useTranslation } from 'contexts/Localization'
import { HelpTooltip } from 'components/PoolList/details'
import { AprValue } from 'components/PoolList/TokenApr'
import { useBlocksPerYear } from 'state/block/hooks'
import { CollectiblesFarm } from 'state/types'
import { getCollectiblesFarmApr } from '../helpers'

const CollectiblesFarmApr: React.FC<{ collectiblesFarm: CollectiblesFarm; bold?: boolean }> = ({
  collectiblesFarm,
  bold,
}) => {
  const { t } = useTranslation()
  const apr = getCollectiblesFarmApr(collectiblesFarm, useBlocksPerYear())

  return (
    <AprValue apr={apr} isFinished={collectiblesFarm.isFinished} isLoading={!apr} bold={bold}>
      <HelpTooltip>
        {t('The PLANT reward APR is calculated this way')}
        <br />
        <br />
        {t('(poolAllocationPoints)')}
        <br />
        &nbsp;&nbsp;&nbsp;{t('.dividedBy(totalAllocationPoints)')}
        <br />
        &nbsp;&nbsp;&nbsp;{t('.dividedBy(totalNFTinPool)')}
        <br />
        &nbsp;&nbsp;&nbsp;{t('.multipliedBy(1 year)')}
      </HelpTooltip>
    </AprValue>
  )
}

export default CollectiblesFarmApr
