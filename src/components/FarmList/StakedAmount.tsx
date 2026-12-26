import React from 'react'
import BigNumber from 'bignumber.js'
import { AddIcon, Flex, Heading, IconButton, MinusIcon } from '@plantswap/uikit'
import Balance from 'components/Balance'
import { useTranslation } from 'contexts/Localization'
import { useLpTokenPrice, usePriceCakeBusd } from 'state/farms/hooks'
import { Farm } from 'state/types'
import { getBalanceNumber } from 'utils/formatBalance'
import { formatStakedBalance, getQuoteTokenPrice } from './helpers'

/** What the wallet has staked, with its value. */
export const StakedAmount: React.FC<{ farm: Farm; stakedBalance: BigNumber }> = ({ farm, stakedBalance }) => {
  const lpPrice = useLpTokenPrice(farm.lpSymbol)
  const cakePrice = usePriceCakeBusd()
  // A garden stakes the token itself: there is no LP supply to work a price out of.
  const tokenPrice = farm.isTokenOnly ? getQuoteTokenPrice(farm, cakePrice) : lpPrice

  return (
    <Flex flexDirection="column" alignItems="flex-start">
      <Heading color={stakedBalance.eq(0) ? 'textDisabled' : 'text'}>{formatStakedBalance(stakedBalance)}</Heading>
      {stakedBalance.gt(0) && tokenPrice.gt(0) && (
        <Balance
          fontSize="12px"
          color="textSubtle"
          decimals={2}
          value={getBalanceNumber(tokenPrice.times(stakedBalance))}
          unit=" USD"
          prefix="~"
        />
      )}
    </Flex>
  )
}

interface StakeButtonsProps {
  onDeposit: () => void
  onWithdraw: () => void
  /** Finished farms only let a stake out. */
  isLive: boolean
  variant: 'secondary' | 'tertiary'
}

export const StakeButtons: React.FC<StakeButtonsProps> = ({ onDeposit, onWithdraw, isLive, variant }) => {
  const { t } = useTranslation()

  return (
    <Flex>
      <IconButton variant={variant} onClick={onWithdraw} mr="6px" aria-label={t('Unstake')}>
        <MinusIcon color="primary" width="14px" />
      </IconButton>
      <IconButton variant={variant} onClick={onDeposit} disabled={!isLive} aria-label={t('Stake')}>
        <AddIcon color="primary" width="14px" />
      </IconButton>
    </Flex>
  )
}
