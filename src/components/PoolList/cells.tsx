import React from 'react'
import styled from 'styled-components'
import { Box, Flex, Skeleton, Text, useMatchBreakpoints, useModal } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import Balance from 'components/Balance'
import { Earnings } from './earnings'

export const BaseCell = styled.div`
  color: black;

  padding: 24px 8px;

  display: flex;
  flex-direction: column;
  justify-content: flex-start;
`

export const CellContent = styled(Flex)`
  flex-direction: column;
  justify-content: center;
  max-height: 40px;
  ${Text} {
    line-height: 1;
  }
`

const StyledNameCell = styled(BaseCell)`
  flex: 5;
  flex-direction: row;
  gap: 8px;
  padding-left: 12px;
  /* The images are as wide as what holds them, up to their size, so they stand in the cell itself. */
  > :first-child {
    flex-shrink: 0;
  }
  ${({ theme }) => theme.mediaQueries.sm} {
    flex: 1 0 150px;
    padding-left: 32px;
  }
`

interface NameCellProps {
  image: React.ReactNode
  title: string
  subtitle?: string
  description?: string
  isStaked: boolean
  isFinished: boolean
}

export const NameCell: React.FC<NameCellProps> = ({ image, title, subtitle, description, isStaked, isFinished }) => {
  const { t } = useTranslation()
  const { isXs, isSm } = useMatchBreakpoints()
  const isSmallScreen = isXs || isSm

  return (
    <StyledNameCell role="cell">
      {image}
      <CellContent>
        {isStaked && (
          <Text fontSize="12px" bold color={isFinished ? 'failure' : 'secondary'} textTransform="uppercase">
            {t('Staked')}
          </Text>
        )}
        <Text bold={!isSmallScreen} small={isSmallScreen}>
          {title}
        </Text>
        {subtitle && (
          <Text fontSize="12px" color="textSubtle">
            {subtitle}
          </Text>
        )}
        {description && (
          <Text fontSize="10px" color="textSubtle">
            {description}
          </Text>
        )}
      </CellContent>
    </StyledNameCell>
  )
}

const CellLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Text fontSize="12px" color="textSubtle" textAlign="left">
    {children}
  </Text>
)

const StyledAprCell = styled(BaseCell)`
  flex: 1 0 50px;
  ${({ theme }) => theme.mediaQueries.md} {
    flex: 0 0 120px;
  }
`

export const AprCell: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <StyledAprCell role="cell">
    <CellContent>
      <CellLabel>{label}</CellLabel>
      {children}
    </CellContent>
  </StyledAprCell>
)

const StyledWideCell = styled(BaseCell)`
  flex: 2 0 100px;
`

export const WideCell: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <StyledWideCell role="cell">
    <CellContent>
      <CellLabel>{label}</CellLabel>
      {children}
    </CellContent>
  </StyledWideCell>
)

interface TotalStakedCellProps {
  label: string
  /** Undefined while it is being read. */
  amount?: number
  symbol: string
}

export const TotalStakedCell: React.FC<TotalStakedCellProps> = ({ label, amount, symbol }) => (
  <WideCell label={label}>
    {amount === undefined ? (
      <Skeleton width="80px" height="16px" />
    ) : (
      <Flex height="20px" alignItems="center">
        <Balance fontSize="16px" value={amount} decimals={0} unit={` ${symbol}`} />
      </Flex>
    )}
  </WideCell>
)

const StyledEarningsCell = styled(BaseCell)`
  flex: 4.5;
  ${({ theme }) => theme.mediaQueries.sm} {
    flex: 1 0 120px;
  }
`

interface EarningsCellProps {
  label: string
  earnings: Earnings
  isLoading: boolean
  /** Opened by a click on the amount. Leave it out where there is nothing to harvest by hand. */
  harvestModal?: React.ReactNode
}

export const EarningsCell: React.FC<EarningsCellProps> = ({ label, earnings, isLoading, harvestModal }) => {
  const { isXs, isSm } = useMatchBreakpoints()
  const isSmallScreen = isXs || isSm
  const { hasEarnings, amount, dollarValue } = earnings
  const [onPresentHarvest] = useModal(harvestModal)

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    event.stopPropagation()
    onPresentHarvest()
  }

  return (
    <StyledEarningsCell role="cell">
      <CellContent>
        <CellLabel>{label}</CellLabel>
        {isLoading ? (
          <Skeleton width="80px" height="16px" />
        ) : (
          <Flex>
            <Box mr="8px" height="32px" onClick={harvestModal && hasEarnings ? handleClick : undefined}>
              <Balance
                mt="4px"
                bold={!isSmallScreen}
                fontSize={isSmallScreen ? '14px' : '16px'}
                color={hasEarnings ? 'primary' : 'textDisabled'}
                decimals={hasEarnings ? 5 : 1}
                value={amount}
              />
              {!hasEarnings && (
                <Text mt="4px" fontSize="12px" color="textDisabled">
                  0 USD
                </Text>
              )}
              {hasEarnings && dollarValue > 0 && (
                <Balance
                  display="inline"
                  fontSize="12px"
                  color="textSubtle"
                  decimals={2}
                  prefix="~"
                  value={dollarValue}
                  unit=" USD"
                />
              )}
            </Box>
          </Flex>
        )}
      </CellContent>
    </StyledEarningsCell>
  )
}
