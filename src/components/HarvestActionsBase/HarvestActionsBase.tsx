import React from 'react'
import { Flex, Button, useModal, Skeleton } from '@plantswap/uikit'
import BigNumber from 'bignumber.js'
import { Token } from 'config/constants/types'
import { useTranslation } from 'contexts/Localization'
import { toSafeBigNumber } from 'utils/formatBalance'
import EarningsAmount from './EarningsAmount'

interface HarvestActionsBaseProps {
  earnings: BigNumber
  rewardToken: Token
  rewardTokenPrice: number
  isBnbPool?: boolean
  isCompoundPool: boolean
  isLoading?: boolean
  collectModalNode: React.ReactNode
}

const HarvestActionsBase: React.FC<HarvestActionsBaseProps> = ({
  earnings,
  rewardToken,
  rewardTokenPrice,
  isCompoundPool,
  isLoading = false,
  collectModalNode,
}) => {
  const { t } = useTranslation()
  const hasEarnings = toSafeBigNumber(earnings).gt(0)

  const [onPresentCollect] = useModal(collectModalNode)

  return (
    <Flex justifyContent="space-between" alignItems="center" mb="16px">
      <Flex flexDirection="column">
        {isLoading ? (
          <Skeleton width="80px" height="48px" />
        ) : (
          <EarningsAmount earnings={earnings} token={rewardToken} tokenPrice={rewardTokenPrice} />
        )}
      </Flex>
      <Button disabled={!hasEarnings} onClick={onPresentCollect}>
        {isCompoundPool ? t('Collect') : t('Harvest')}
      </Button>
    </Flex>
  )
}

export default HarvestActionsBase
