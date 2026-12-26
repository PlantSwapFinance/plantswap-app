import React from 'react'
import styled from 'styled-components'
import { Button, Skeleton, Text } from '@plantswap/uikit'
import ConnectWalletButton from 'components/ConnectWalletButton'
import { useTranslation } from 'contexts/Localization'
import { Farm } from 'state/types'
import ApprovePrompt from '../ApprovePrompt'
import { StakeButtons, StakedAmount } from '../StakedAmount'
import useFarmStake from '../useFarmStake'
import { ActionContainer, ActionContent, ActionTitles } from './styles'

// The approve and get-token states carry a helper line under the button, so let them grow past the fixed row height.
const ApprovalActionContainer = styled(ActionContainer)`
  ${({ theme }) => theme.mediaQueries.sm} {
    max-height: none;
  }
`

interface StakeSectionProps {
  farm: Farm
  isLive: boolean
  userDataReady: boolean
}

const StakeSection: React.FC<StakeSectionProps> = ({ farm, isLive, userDataReady }) => {
  const { t } = useTranslation()
  const { account, tokenBalance, stakedBalance, isApproved, onPresentDeposit, onPresentWithdraw } = useFarmStake(farm)

  const startTitle = (
    <ActionTitles>
      <Text bold textTransform="uppercase" color="textSubtle" fontSize="12px">
        {farm.isTokenOnly ? t('Start Gardening') : t('Start Farming')}
      </Text>
    </ActionTitles>
  )

  if (!account) {
    return (
      <ActionContainer>
        {startTitle}
        <ConnectWalletButton width="100%" />
      </ActionContainer>
    )
  }

  if (!userDataReady) {
    return (
      <ActionContainer>
        {startTitle}
        <Skeleton width={180} marginBottom={28} marginTop={14} />
      </ActionContainer>
    )
  }

  if (!isApproved) {
    return (
      <ApprovalActionContainer>
        {startTitle}
        <ApprovePrompt
          farm={farm}
          needsToken={isLive && tokenBalance.isZero() && stakedBalance.isZero()}
          variant="secondary"
        />
      </ApprovalActionContainer>
    )
  }

  if (stakedBalance.isZero()) {
    return (
      <ActionContainer>
        <ActionTitles>
          <Text bold textTransform="uppercase" color="textSubtle" fontSize="12px" pr="4px">
            {t('Stake')}
          </Text>
          <Text bold textTransform="uppercase" color="secondary" fontSize="12px">
            {farm.lpSymbol}
          </Text>
        </ActionTitles>
        <Button width="100%" onClick={onPresentDeposit} variant="secondary" disabled={!isLive}>
          {farm.isTokenOnly ? t('Stake %symbol%', { symbol: farm.lpSymbol }) : t('Stake LP')}
        </Button>
      </ActionContainer>
    )
  }

  return (
    <ActionContainer>
      <ActionTitles>
        <Text bold textTransform="uppercase" color="secondary" fontSize="12px" pr="4px">
          {farm.lpSymbol}
        </Text>
        <Text bold textTransform="uppercase" color="textSubtle" fontSize="12px">
          {t('Staked')}
        </Text>
      </ActionTitles>
      <ActionContent>
        <StakedAmount farm={farm} stakedBalance={stakedBalance} />
        <StakeButtons onDeposit={onPresentDeposit} onWithdraw={onPresentWithdraw} isLive={isLive} variant="secondary" />
      </ActionContent>
    </ActionContainer>
  )
}

export default StakeSection
