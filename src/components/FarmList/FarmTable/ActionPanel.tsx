import React from 'react'
import styled, { keyframes, css } from 'styled-components'
import { Text } from '@plantswap/uikit'
import { CommunityTag, CoreTag, DualTag } from 'components/Tags'
import { useTranslation } from 'contexts/Localization'
import FarmLinks from '../FarmLinks'
import HarvestSection from '../HarvestSection'
import { AprCell, LiquidityCell, MultiplierCell } from './cells'
import type { RowProps } from './Row'
import StakeSection from './StakeSection'
import { ActionContainer } from './styles'

const expandAnimation = keyframes`
  from {
    max-height: 0px;
  }
  to {
    max-height: 900px;
  }
`

const collapseAnimation = keyframes`
  from {
    max-height: 900px;
  }
  to {
    max-height: 0px;
  }
`

const Container = styled.div<{ $expanded: boolean }>`
  animation: ${({ $expanded }) =>
    $expanded
      ? css`
          ${expandAnimation} 300ms linear forwards
        `
      : css`
          ${collapseAnimation} 300ms linear forwards
        `};
  overflow: hidden;
  background: ${({ theme }) => theme.colors.background};
  display: flex;
  width: 100%;
  flex-direction: column-reverse;
  padding: 24px;

  ${({ theme }) => theme.mediaQueries.lg} {
    flex-direction: row;
    padding: 16px 32px;
  }
`

const TagsContainer = styled.div`
  display: flex;
  align-items: center;
  margin-top: 25px;

  ${({ theme }) => theme.mediaQueries.sm} {
    margin-top: 16px;
  }

  > div {
    height: 24px;
    padding: 0 6px;
    font-size: 14px;
    margin-right: 4px;

    svg {
      width: 14px;
    }
  }
`

const ActionsContainer = styled.div`
  display: flex;
  flex-direction: column;

  ${({ theme }) => theme.mediaQueries.sm} {
    flex-direction: row;
    align-items: center;
    flex-grow: 1;
    flex-basis: 0;
  }
`

const InfoContainer = styled.div`
  min-width: 200px;
`

const ValueContainer = styled.div`
  display: block;

  ${({ theme }) => theme.mediaQueries.lg} {
    display: none;
  }
`

const ValueWrapper = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 4px 0px;
`

interface ActionPanelProps extends RowProps {
  expanded: boolean
}

const ActionPanel: React.FC<ActionPanelProps> = ({ farm, plantPrice, isLive, userDataReady, expanded }) => {
  const { t } = useTranslation()

  return (
    <Container $expanded={expanded}>
      <InfoContainer>
        <FarmLinks farm={farm} isLive={isLive} />
        {farm.depositFee > 0 && (
          <Text fontSize="14px" color="textSubtle" mt="4px">
            {t('Deposit Fee')}: {farm.depositFee / 100}%
          </Text>
        )}
        <TagsContainer>
          {farm.isCommunity ? <CommunityTag /> : <CoreTag />}
          {farm.dual ? <DualTag /> : null}
        </TagsContainer>
      </InfoContainer>
      <ValueContainer>
        <ValueWrapper>
          <Text>{t('APR')}</Text>
          <AprCell farm={farm} plantPrice={plantPrice} />
        </ValueWrapper>
        <ValueWrapper>
          <Text>{t('Multiplier')}</Text>
          <MultiplierCell farm={farm} />
        </ValueWrapper>
        <ValueWrapper>
          <Text>{t('Liquidity')}</Text>
          <LiquidityCell farm={farm} />
        </ValueWrapper>
      </ValueContainer>
      <ActionsContainer>
        <ActionContainer>
          <HarvestSection farm={farm} plantPrice={plantPrice} userDataReady={userDataReady} />
        </ActionContainer>
        <StakeSection farm={farm} isLive={isLive} userDataReady={userDataReady} />
      </ActionsContainer>
    </Container>
  )
}

export default ActionPanel
