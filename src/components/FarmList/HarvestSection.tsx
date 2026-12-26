import React from 'react'
import BigNumber from 'bignumber.js'
import { Button, Flex, Heading, Skeleton, Text } from '@plantswap/uikit'
import Balance from 'components/Balance'
import { useTranslation } from 'contexts/Localization'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import useHarvestFarmAction from 'hooks/useHarvestFarmAction'
import { Farm } from 'state/types'
import { BIG_ZERO } from 'utils/bigNumber'
import { getBalanceAmount } from 'utils/formatBalance'

interface HarvestSectionProps {
  farm: Farm
  plantPrice: BigNumber
  userDataReady: boolean
}

/** The PLANT a farm owes the wallet, and the button that collects it. */
const HarvestSection: React.FC<HarvestSectionProps> = ({ farm, plantPrice, userDataReady }) => {
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()
  const earnings = account ? getBalanceAmount(farm.userData?.earnings) : BIG_ZERO
  const earningsUsd = earnings.times(plantPrice).toNumber()
  const { harvest, pendingTx } = useHarvestFarmAction(farm.pid, earnings.toNumber())

  return (
    <>
      <Flex>
        <Text bold textTransform="uppercase" color="secondary" fontSize="12px" pr="4px">
          PLANT
        </Text>
        <Text bold textTransform="uppercase" color="textSubtle" fontSize="12px">
          {t('Earned')}
        </Text>
      </Flex>
      <Flex justifyContent="space-between" alignItems="center">
        <Flex flexDirection="column" alignItems="flex-start">
          <Heading color={earnings.eq(0) ? 'textDisabled' : 'text'}>
            {userDataReady ? earnings.toFixed(3, BigNumber.ROUND_DOWN) : <Skeleton width={60} />}
          </Heading>
          {earningsUsd > 0 && (
            <Balance fontSize="12px" color="textSubtle" decimals={2} value={earningsUsd} unit=" USD" prefix="~" />
          )}
        </Flex>
        <Button
          disabled={earnings.eq(0) || pendingTx || !userDataReady}
          onClick={(event) => harvest(event.currentTarget)}
          ml="4px"
        >
          {t('Harvest')}
        </Button>
      </Flex>
    </>
  )
}

export default HarvestSection
