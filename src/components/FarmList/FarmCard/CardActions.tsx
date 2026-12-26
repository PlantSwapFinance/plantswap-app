import React from 'react'
import BigNumber from 'bignumber.js'
import { Box, Button, Flex, Skeleton, Text } from '@plantswap/uikit'
import ConnectWalletButton from 'components/ConnectWalletButton'
import { useTranslation } from 'contexts/Localization'
import { Farm } from 'state/types'
import ApprovePrompt from '../ApprovePrompt'
import HarvestSection from '../HarvestSection'
import { StakeButtons, StakedAmount } from '../StakedAmount'
import useFarmStake from '../useFarmStake'

interface CardActionsProps {
  farm: Farm
  plantPrice: BigNumber
  isLive: boolean
  userDataReady: boolean
}

const CardActions: React.FC<CardActionsProps> = ({ farm, plantPrice, isLive, userDataReady }) => {
  const { t } = useTranslation()
  const { account, tokenBalance, stakedBalance, isApproved, onPresentDeposit, onPresentWithdraw } = useFarmStake(farm)

  const renderStake = () => {
    if (!account) return <ConnectWalletButton mt="8px" width="100%" />
    if (!userDataReady) return <Skeleton height={48} mt="8px" />
    if (!isApproved) {
      return (
        <Box mt="8px">
          <ApprovePrompt farm={farm} needsToken={isLive && tokenBalance.isZero() && stakedBalance.isZero()} />
        </Box>
      )
    }
    return (
      <Flex justifyContent="space-between" alignItems="center">
        <StakedAmount farm={farm} stakedBalance={stakedBalance} />
        {stakedBalance.isZero() ? (
          <Button onClick={onPresentDeposit} disabled={!isLive}>
            {farm.isTokenOnly ? t('Stake %symbol%', { symbol: farm.lpSymbol }) : t('Stake LP')}
          </Button>
        ) : (
          <StakeButtons
            onDeposit={onPresentDeposit}
            onWithdraw={onPresentWithdraw}
            isLive={isLive}
            variant="tertiary"
          />
        )}
      </Flex>
    )
  }

  return (
    <Box pt="16px">
      <HarvestSection farm={farm} plantPrice={plantPrice} userDataReady={userDataReady} />
      <Flex mt="8px">
        <Text bold textTransform="uppercase" color="secondary" fontSize="12px" pr="4px">
          {farm.lpSymbol}
        </Text>
        <Text bold textTransform="uppercase" color="textSubtle" fontSize="12px">
          {t('Staked')}
        </Text>
      </Flex>
      {renderStake()}
    </Box>
  )
}

export default CardActions
