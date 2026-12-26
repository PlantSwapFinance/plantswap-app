import React from 'react'
import styled from 'styled-components'
import BigNumber from 'bignumber.js'
import { ChevronDownIcon, Flex, HelpIcon, Skeleton, Text, useMatchBreakpoints, useTooltip } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import { Farm } from 'state/types'
import { getBalanceNumber } from 'utils/formatBalance'
import ApyButton from '../ApyButton'
import FarmTokenImage from '../FarmTokenImage'
import { formatLiquidity, getDisplayApr, getLpLabel, hasStake } from '../helpers'
import { FarmWithStakedValue } from '../types'

const NameContainer = styled.div`
  padding-left: 16px;
  display: flex;
  align-items: center;

  ${({ theme }) => theme.mediaQueries.sm} {
    padding-left: 32px;
  }
`

const TokenWrapper = styled.div`
  padding-right: 8px;
  width: 24px;

  ${({ theme }) => theme.mediaQueries.sm} {
    width: 40px;
  }
`

export const NameCell: React.FC<{ farm: Farm }> = ({ farm }) => {
  const { t } = useTranslation()

  return (
    <NameContainer>
      <TokenWrapper>
        <FarmTokenImage farm={farm} size={40} />
      </TokenWrapper>
      <div>
        {hasStake(farm) && (
          <Text color="secondary" fontSize="12px" bold textTransform="uppercase">
            {farm.isTokenOnly ? t('Gardening') : t('Farming')}
          </Text>
        )}
        <Text bold>{getLpLabel(farm)}</Text>
      </div>
    </NameContainer>
  )
}

export const EarnedCell: React.FC<{ farm: Farm; userDataReady: boolean }> = ({ farm, userDataReady }) => {
  const earnings = getBalanceNumber(farm.userData?.earnings)

  if (!userDataReady) return <Skeleton width={60} />
  return <Text color={earnings ? 'text' : 'textDisabled'}>{earnings.toLocaleString()}</Text>
}

const AprContainer = styled.div`
  display: flex;
  align-items: center;
  color: ${({ theme }) => theme.colors.text};

  button {
    width: 20px;
    height: 20px;

    svg {
      path {
        fill: ${({ theme }) => theme.colors.textSubtle};
      }
    }
  }
`

const AprWrapper = styled.div`
  min-width: 60px;
  text-align: left;
`

interface AprCellProps {
  farm: FarmWithStakedValue
  plantPrice: BigNumber
  hideButton?: boolean
}

export const AprCell: React.FC<AprCellProps> = ({ farm, plantPrice, hideButton = false }) => {
  if (farm.apr) {
    return (
      <AprContainer>
        <AprWrapper>{getDisplayApr(farm)}%</AprWrapper>
        {!hideButton && <ApyButton farm={farm} plantPrice={plantPrice} />}
      </AprContainer>
    )
  }
  return (
    <AprContainer>
      <AprWrapper>{farm.apr === 0 ? '0%' : <Skeleton width={60} />}</AprWrapper>
    </AprContainer>
  )
}

const ValueWrapper = styled.div<{ $minWidth: number }>`
  min-width: ${({ $minWidth }) => $minWidth}px;
  text-align: right;
  margin-right: 14px;

  ${({ theme }) => theme.mediaQueries.lg} {
    text-align: left;
    margin-right: 0;
  }
`

const ReferenceElement = styled.div`
  display: inline-block;
`

interface ValueWithHelpProps {
  /** Shows as loading while it is null. */
  value: string | null
  help: React.ReactNode
  minWidth: number
}

const ValueWithHelp: React.FC<ValueWithHelpProps> = ({ value, help, minWidth }) => {
  const { targetRef, tooltip, tooltipVisible } = useTooltip(help, { placement: 'top-end', tooltipOffset: [20, 10] })

  return (
    <Flex alignItems="center">
      <ValueWrapper $minWidth={minWidth}>
        {value ? <Text>{value}</Text> : <Skeleton width={Math.min(minWidth, 60)} />}
      </ValueWrapper>
      <ReferenceElement ref={targetRef}>
        <HelpIcon color="textSubtle" />
      </ReferenceElement>
      {tooltipVisible && tooltip}
    </Flex>
  )
}

export const LiquidityCell: React.FC<{ farm: FarmWithStakedValue }> = ({ farm }) => {
  const { t } = useTranslation()

  return (
    <ValueWithHelp
      value={formatLiquidity(farm)}
      help={
        farm.isTokenOnly
          ? t('Total value of the funds in this garden’s liquidity pool')
          : t('Total value of the funds in this farm’s liquidity pool')
      }
      minWidth={110}
    />
  )
}

export const MultiplierCell: React.FC<{ farm: Farm }> = ({ farm }) => {
  const { t } = useTranslation()

  return (
    <ValueWithHelp
      value={farm.multiplier ? farm.multiplier.toLowerCase() : null}
      help={
        <>
          {farm.isTokenOnly
            ? t('The multiplier represents the amount of PLANT rewards each garden gets.')
            : t('The multiplier represents the amount of PLANT rewards each farm gets.')}
          <br />
          <br />
          {farm.isTokenOnly
            ? t(
                'For example, if a 1x garden was getting 1 PLANT per block, a 40x garden would be getting 40 PLANT per block.',
              )
            : t(
                'For example, if a 1x farm was getting 1 PLANT per block, a 40x farm would be getting 40 PLANT per block.',
              )}
        </>
      }
      minWidth={36}
    />
  )
}

// A button, so the row it sits in can be opened from the keyboard. Its click is handled by the row.
const DetailsButton = styled.button`
  display: flex;
  width: 100%;
  justify-content: flex-end;
  padding: 0 8px 0 0;
  border: 0;
  background: none;
  font: inherit;
  cursor: pointer;
  color: ${({ theme }) => theme.colors.primary};

  ${({ theme }) => theme.mediaQueries.sm} {
    padding-right: 0px;
  }
`

const ArrowIcon = styled(ChevronDownIcon)<{ $toggled: boolean }>`
  transform: ${({ $toggled }) => ($toggled ? 'rotate(180deg)' : 'rotate(0)')};
  height: 20px;
`

export const DetailsCell: React.FC<{ expanded: boolean }> = ({ expanded }) => {
  const { t } = useTranslation()
  const { isXl } = useMatchBreakpoints()

  return (
    <DetailsButton type="button" aria-expanded={expanded} aria-label={t('Details')}>
      {isXl && t('Details')}
      <ArrowIcon color="primary" $toggled={expanded} />
    </DetailsButton>
  )
}
