import React from 'react'
import styled from 'styled-components'
import BigNumber from 'bignumber.js'
import { Text } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import { VerticalGarden } from 'state/types'
import { getBalanceNumber } from 'utils/formatBalance'
import { earnsPlant } from './towerData'

const LabelButton = styled.button<{ $expanded: boolean; $finished: boolean; $compact: boolean }>`
  position: absolute;
  top: 0;
  left: 0;
  /* Shown once the scene has placed it over its tower. */
  visibility: hidden;
  will-change: transform;
  z-index: ${({ $expanded }) => ($expanded ? 3 : 1)};
  pointer-events: auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: ${({ $compact }) => ($compact ? '2px 8px' : '6px 12px')};
  border: 1px solid ${({ theme }) => theme.colors.cardBorder};
  border-radius: 12px;
  background: ${({ theme }) => theme.card.background};
  box-shadow: 0px 2px 8px rgba(25, 19, 38, 0.18);
  opacity: ${({ $finished, $expanded }) => ($finished && !$expanded ? 0.8 : 1)};
  font-family: inherit;
  text-align: center;
  white-space: nowrap;
  cursor: pointer;

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.secondary};
    outline-offset: 2px;
  }
`

const Details = styled.dl`
  display: grid;
  grid-template-columns: auto auto;
  gap: 2px 12px;
  margin: 6px 0 0;
  padding-top: 6px;
  border-top: 1px solid ${({ theme }) => theme.colors.cardBorder};
  text-align: left;

  dd {
    margin: 0;
    text-align: right;
  }
`

const formatAmount = (value: number, maximumFractionDigits = 2) =>
  value.toLocaleString(undefined, { maximumFractionDigits })

const formatPercent = (value: BigNumber) => `${formatAmount(value.toNumber())}%`

export interface TowerLabelProps {
  verticalGarden: VerticalGarden
  rewardTokenApr: BigNumber
  plantTokenApr: BigNumber
  /** Shows the extra rows: earned, total staked, deposit fee. */
  expanded: boolean
  /** One short line until expanded, for farms with too many towers to fit full labels. */
  compact: boolean
  selected: boolean
  onSelect: () => void
  onHoverChange: (hovered: boolean) => void
  buttonRef: (element: HTMLButtonElement | null) => void
}

/**
 * The label floating above a tower. It is a real button, so every garden can
 * be reached and opened from the keyboard, and it carries the same numbers
 * as the garden's card.
 */
const TowerLabel: React.FC<TowerLabelProps> = ({
  verticalGarden,
  rewardTokenApr,
  plantTokenApr,
  expanded,
  compact,
  selected,
  onSelect,
  onHoverChange,
  buttonRef,
}) => {
  const { t } = useTranslation()
  const { stakingToken, stakingRewardToken, verticalEarningToken, isFinished, totalStaked, depositFee, userData } =
    verticalGarden
  const withPlant = earnsPlant(verticalGarden)

  const earnSymbols = withPlant
    ? `🌱${verticalEarningToken.symbol} + ${stakingRewardToken.symbol}`
    : stakingRewardToken.symbol
  const stakedBalance = getBalanceNumber(userData?.stakedBalance, stakingToken.decimals)
  const pendingReward = getBalanceNumber(userData?.pendingReward, stakingRewardToken.decimals)
  const pendingPlantReward = getBalanceNumber(userData?.pendingPlantReward, verticalEarningToken.decimals)

  let aprText = t('Finished')
  if (!isFinished) {
    aprText = withPlant
      ? `${t('APR')} ${formatPercent(plantTokenApr)} + ${formatPercent(rewardTokenApr)}`
      : `${t('APR')} ${formatPercent(rewardTokenApr)}`
  }

  let earnedText = `${formatAmount(pendingReward, 4)} ${stakingRewardToken.symbol}`
  if (withPlant) {
    earnedText = `${formatAmount(pendingPlantReward, 4)} ${verticalEarningToken.symbol} + ${earnedText}`
  }

  const title = `${t('Earn')} ${earnSymbols}`
  const subtitle = `${t('Stake')} ${stakingToken.symbol} · ${aprText}`
  const stakeText =
    stakedBalance > 0 ? `${t('Your stake')}: ${formatAmount(stakedBalance, 4)} ${stakingToken.symbol}` : undefined
  const isCompact = compact && !expanded

  return (
    <LabelButton
      ref={buttonRef}
      type="button"
      // The compact label drops most of the text, so the name spells it out.
      aria-label={[title, subtitle, stakeText].filter(Boolean).join(', ')}
      $expanded={expanded}
      $finished={Boolean(isFinished)}
      $compact={isCompact}
      aria-pressed={selected}
      onClick={onSelect}
      onMouseEnter={() => onHoverChange(true)}
      onMouseLeave={() => onHoverChange(false)}
      onFocus={() => onHoverChange(true)}
      onBlur={() => onHoverChange(false)}
    >
      {isCompact ? (
        <Text bold fontSize="12px" color={isFinished ? 'textDisabled' : stakeText ? 'secondary' : 'text'}>
          {isFinished
            ? `${stakingToken.symbol} · ${t('Finished')}`
            : `${stakingToken.symbol} · ${formatAmount(plantTokenApr.plus(rewardTokenApr).toNumber(), 1)}%`}
        </Text>
      ) : (
        <>
          <Text bold fontSize="14px" color={isFinished ? 'textDisabled' : 'text'}>
            {title}
          </Text>
          <Text fontSize="12px" color="textSubtle">
            {subtitle}
          </Text>
          {stakeText && (
            <Text fontSize="12px" bold color="secondary">
              {stakeText}
            </Text>
          )}
        </>
      )}
      {expanded && (
        <Details>
          {userData && (
            <>
              <Text as="dt" fontSize="12px" color="textSubtle">
                {t('Earned')}
              </Text>
              <Text as="dd" fontSize="12px">
                {earnedText}
              </Text>
            </>
          )}
          <Text as="dt" fontSize="12px" color="textSubtle">
            {t('Total staked')}
          </Text>
          <Text as="dd" fontSize="12px">
            {`${formatAmount(getBalanceNumber(totalStaked, stakingToken.decimals), 0)} ${stakingToken.symbol}`}
          </Text>
          {depositFee !== undefined && (
            <>
              <Text as="dt" fontSize="12px" color="textSubtle">
                {t('Deposit fee')}
              </Text>
              <Text as="dd" fontSize="12px">
                {`${formatAmount(depositFee / 100)}%`}
              </Text>
            </>
          )}
        </Details>
      )}
    </LabelButton>
  )
}

export default TowerLabel
