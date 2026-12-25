import React from 'react'
import BigNumber from 'bignumber.js'
import { Button, Flex, Heading } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import { getBalanceAmount } from 'utils/formatBalance'
import { BIG_ZERO } from 'utils/bigNumber'
import { usePricePlantBusd } from 'state/farms/hooks'
import Balance from 'components/Balance'
import useHarvestFarmAction from 'hooks/useHarvestFarmAction'
import useActiveWeb3React from '../../../../hooks/useActiveWeb3React'

interface GardenCardActionsProps {
  earnings?: BigNumber
  pid?: number
}

const HarvestAction: React.FC<GardenCardActionsProps> = ({ earnings, pid }) => {
  const { account } = useActiveWeb3React()
  const { t } = useTranslation()
  const plantPrice = usePricePlantBusd()
  const rawEarningsBalance = account ? getBalanceAmount(earnings) : BIG_ZERO
  const { harvest, pendingTx } = useHarvestFarmAction(pid, rawEarningsBalance.toNumber())
  const displayBalance = rawEarningsBalance.toFixed(3, BigNumber.ROUND_DOWN)
  const earningsBusd = rawEarningsBalance ? rawEarningsBalance.multipliedBy(plantPrice).toNumber() : 0

  return (
    <Flex mb="8px" justifyContent="space-between" alignItems="center">
      <Flex flexDirection="column" alignItems="flex-start">
        <Heading color={rawEarningsBalance.eq(0) ? 'textDisabled' : 'text'}>{displayBalance}</Heading>
        {earningsBusd > 0 && (
          <Balance fontSize="12px" color="textSubtle" decimals={2} value={earningsBusd} unit=" USD" prefix="~" />
        )}
      </Flex>
      <Button disabled={rawEarningsBalance.eq(0) || pendingTx} onClick={(event) => harvest(event.currentTarget)}>
        {t('Harvest')}
      </Button>
    </Flex>
  )
}

export default HarvestAction
