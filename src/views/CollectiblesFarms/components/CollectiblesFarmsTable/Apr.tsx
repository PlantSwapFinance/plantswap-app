import React from 'react'
import { Flex, HelpIcon, Skeleton, FlexProps, useTooltip } from '@plantswap/uikit'
import Balance from 'components/Balance'
import { useBlocksPerYear } from 'state/block/hooks'
import { CollectiblesFarm } from 'state/types'
import { useTranslation } from 'contexts/Localization'
import { getCollectiblesFarmApr } from '../../helpers'

interface AprProps extends FlexProps {
  collectiblesFarm: CollectiblesFarm
  showIcon?: boolean
}

const Apr: React.FC<AprProps> = ({ collectiblesFarm, ...props }) => {
  const { isFinished } = collectiblesFarm
  const { t } = useTranslation()

  const rewardTokenApy = getCollectiblesFarmApr(collectiblesFarm, useBlocksPerYear())

  const {
    targetRef: aprTargetRef,
    tooltip: aprTooltip,
    tooltipVisible: aprTooltipVisible,
  } = useTooltip(<div>{t('The PLANT reward APR is calculated this way')}
  <br />
  <br />{t('(poolAllocationPoints)')}
  <br />&nbsp;&nbsp;&nbsp;{t('.dividedBy(totalAllocationPoints)')}
  <br />&nbsp;&nbsp;&nbsp;{t('.dividedBy(totalNFTinPool)')}
  <br />&nbsp;&nbsp;&nbsp;{t('.multipliedBy(1 year)')}
</div>, {
    placement: 'bottom',
  })

  return (
    <Flex alignItems="center" justifyContent="space-between" {...props}>
      {rewardTokenApy || isFinished ? (
        <>
          <Balance
            fontSize="16px"
            isDisabled={isFinished}
            value={isFinished ? 0 : rewardTokenApy}
            decimals={2}
            unit="%"
          />
          <span ref={aprTargetRef}>
            <HelpIcon color="textSubtle" width="20px" ml="6px" mt="4px" />
          </span>
          {aprTooltipVisible && aprTooltip}
        </>
      ) : (
        <Skeleton width="80px" height="16px" />
      )}
    </Flex>
  )
}

export default Apr
