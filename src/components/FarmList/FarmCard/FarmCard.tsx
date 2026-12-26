import React, { useState } from 'react'
import BigNumber from 'bignumber.js'
import styled, { keyframes } from 'styled-components'
import { Box, Flex, Text, Skeleton } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import ExpandableSectionButton from 'components/ExpandableSectionButton'
import ApyButton from '../ApyButton'
import FarmLinks from '../FarmLinks'
import { formatLiquidity, getDisplayApr } from '../helpers'
import { FarmWithStakedValue } from '../types'
import CardActions from './CardActions'
import CardHeading from './CardHeading'

const AccentGradient = keyframes`  
  0% {
    background-position: 50% 0%;
  }
  50% {
    background-position: 50% 100%;
  }
  100% {
    background-position: 50% 0%;
  }
`

const StyledCardAccent = styled.div`
  background: ${({ theme }) => `linear-gradient(180deg, ${theme.colors.primaryBright}, ${theme.colors.secondary})`};
  background-size: 400% 400%;
  animation: ${AccentGradient} 2s linear infinite;
  border-radius: 32px;
  position: absolute;
  top: -1px;
  right: -1px;
  bottom: -3px;
  left: -1px;
  z-index: -1;
`

const FCard = styled.div<{ $isPromoted: boolean }>`
  align-self: baseline;
  background: ${(props) => props.theme.card.background};
  border-radius: ${({ theme, $isPromoted }) => ($isPromoted ? '31px' : theme.radii.card)};
  box-shadow: 0px 1px 4px rgba(25, 19, 38, 0.15);
  display: flex;
  flex-direction: column;
  justify-content: space-around;
  padding: 24px;
  position: relative;
  text-align: center;
`

const Divider = styled.div`
  background-color: ${({ theme }) => theme.colors.cardBorder};
  height: 1px;
  margin: 28px auto;
  width: 100%;
`

interface FarmCardProps {
  farm: FarmWithStakedValue
  plantPrice: BigNumber
  isLive: boolean
  userDataReady: boolean
}

const FarmCard: React.FC<FarmCardProps> = ({ farm, plantPrice, isLive, userDataReady }) => {
  const { t } = useTranslation()
  const [showDetails, setShowDetails] = useState(false)

  const isPromoted = farm.token.symbol === 'PLANT'
  const totalLiquidity = formatLiquidity(farm)
  // A single token earns no trading fees.
  const earnLabel = farm.dual?.earnLabel ?? (farm.isTokenOnly ? 'PLANT' : t('PLANT + Fees'))

  return (
    <FCard $isPromoted={isPromoted}>
      {isPromoted && <StyledCardAccent />}
      <CardHeading farm={farm} />
      {isLive && (
        <Flex justifyContent="space-between" alignItems="center">
          <Text>{t('APR')}:</Text>
          <Text bold style={{ display: 'flex', alignItems: 'center' }}>
            {farm.apr ? (
              <>
                <ApyButton farm={farm} plantPrice={plantPrice} />
                {getDisplayApr(farm)}%
              </>
            ) : (
              <Skeleton height={24} width={80} />
            )}
          </Text>
        </Flex>
      )}
      <Flex justifyContent="space-between">
        <Text>{t('Earn')}:</Text>
        <Text bold>{earnLabel}</Text>
      </Flex>
      {farm.depositFee > 0 && (
        <Flex justifyContent="space-between">
          <Text>{t('Deposit Fee')}:</Text>
          <Text bold>{farm.depositFee / 100}%</Text>
        </Flex>
      )}
      <CardActions farm={farm} plantPrice={plantPrice} isLive={isLive} userDataReady={userDataReady} />
      <Divider />
      <ExpandableSectionButton onClick={() => setShowDetails(!showDetails)} expanded={showDetails} />
      {showDetails && (
        <Box mt="24px">
          <Flex justifyContent="space-between">
            <Text>{t('Total Liquidity')}:</Text>
            {totalLiquidity ? <Text>{totalLiquidity}</Text> : <Skeleton width={75} height={25} />}
          </Flex>
          <FarmLinks farm={farm} isLive={isLive} />
        </Box>
      )}
    </FCard>
  )
}

export default FarmCard
