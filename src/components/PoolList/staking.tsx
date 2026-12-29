import React from 'react'
import styled from 'styled-components'
import BigNumber from 'bignumber.js'
import {
  AddIcon,
  AutoRenewIcon,
  Button,
  Flex,
  IconButton,
  MinusIcon,
  Skeleton,
  Text,
  useModal,
  useTooltip,
} from '@plantswap/uikit'
import { Token } from 'config/constants/types'
import { useTranslation } from 'contexts/Localization'
import Balance from 'components/Balance'
import ConnectWalletButton from 'components/ConnectWalletButton'
import LowBnbBalanceNotice from 'components/LowBnbBalanceNotice'
import { getBalanceNumber } from 'utils/formatBalance'
import useActiveWeb3React from '../../hooks/useActiveWeb3React'
import { ActionContainer, ActionContent, ActionTitles } from './ActionPanel'
import NotEnoughTokensModal from './NotEnoughTokensModal'

/** What a wallet can do with its stake in one pool. Each kind of pool builds it with its own contract hooks. */
export interface Staking {
  /** What is staked, such as `CAKE`. */
  symbol: string
  /** The amount staked, already rendered. */
  stakedAmount: React.ReactNode
  /** The wallet's data is still being read. */
  isLoading: boolean
  isStaked: boolean
  isFinished: boolean
  /** The wallet staked all the pool lets one wallet stake. */
  isLimitReached?: boolean
  /** How much can be withdrawn is not known yet, so nothing can be unstaked. */
  isUnstakeOnHold?: boolean
  /** Set while the pool's contract may not take the wallet's tokens yet. */
  approval?: {
    label: string
    isPending: boolean
    onApprove: () => void
  }
  onStake: () => void
  onUnstake: () => void
}

interface StakeModals {
  symbol: string
  /** The wallet holds something it can stake. */
  hasTokens: boolean
  stakeModal: React.ReactNode
  unstakeModal: React.ReactNode
}

export const useStakeModals = ({ symbol, hasTokens, stakeModal, unstakeModal }: StakeModals) => {
  const [onPresentTokenRequired] = useModal(<NotEnoughTokensModal tokenSymbol={symbol} />)
  const [onPresentStake] = useModal(stakeModal)
  const [onUnstake] = useModal(unstakeModal)
  return { onStake: hasTokens ? onPresentStake : onPresentTokenRequired, onUnstake }
}

interface StakedTokenAmountProps {
  balance: BigNumber
  token: Token
  tokenPrice: number
}

export const StakedTokenAmount: React.FC<StakedTokenAmountProps> = ({ balance, token, tokenPrice }) => {
  const amount = getBalanceNumber(balance, token.decimals)
  return (
    <>
      <Balance lineHeight="1" bold fontSize="20px" decimals={5} value={amount} />
      {tokenPrice > 0 && (
        <Balance fontSize="12px" color="textSubtle" decimals={2} value={amount * tokenPrice} unit=" USD" prefix="~" />
      )}
    </>
  )
}

const InlineText = styled(Text)`
  display: inline;
  font-size: 12px;
  text-transform: uppercase;
`

/** A small title of two words, the first one highlighted: `CAKE earned`, `stake CAKE`. */
export const ActionTitle: React.FC<{ highlighted: string; children: React.ReactNode }> = ({
  highlighted,
  children,
}) => (
  <div>
    <InlineText color="secondary" bold>
      {highlighted}{' '}
    </InlineText>
    <InlineText color="textSubtle" bold>
      {children}
    </InlineText>
  </div>
)

const StakeTitle: React.FC<{ staking: Staking }> = ({ staking: { isStaked, symbol } }) => {
  const { t } = useTranslation()
  return isStaked ? (
    <ActionTitle highlighted={symbol}>{t('Staked')}</ActionTitle>
  ) : (
    <ActionTitle highlighted={t('Stake')}>{symbol}</ActionTitle>
  )
}

const ApproveButton: React.FC<{ approval: Staking['approval']; variant?: 'secondary' }> = ({ approval, variant }) => (
  <Button
    width="100%"
    variant={variant}
    isLoading={approval.isPending}
    disabled={approval.isPending}
    endIcon={approval.isPending ? <AutoRenewIcon spin color="currentColor" /> : null}
    onClick={approval.onApprove}
  >
    {approval.label}
  </Button>
)

const StakeButtons: React.FC<{ staking: Staking }> = ({ staking }) => {
  const { t } = useTranslation()
  const { onStake, onUnstake, isFinished, isLimitReached, isUnstakeOnHold } = staking
  const { targetRef, tooltip, tooltipVisible } = useTooltip(
    t('You’ve already staked the maximum amount you can stake in this pool!'),
    { placement: 'bottom' },
  )

  return (
    <Flex>
      <IconButton variant="secondary" onClick={onUnstake} disabled={isUnstakeOnHold} mr="6px" aria-label={t('Unstake')}>
        <MinusIcon color={isUnstakeOnHold ? 'textDisabled' : 'primary'} width="14px" />
      </IconButton>
      <span ref={targetRef}>
        <IconButton
          variant="secondary"
          onClick={onStake}
          disabled={isFinished || isLimitReached}
          aria-label={t('Stake')}
        >
          <AddIcon color={isLimitReached ? 'textDisabled' : 'primary'} width="14px" />
        </IconButton>
      </span>
      {isLimitReached && tooltipVisible && tooltip}
    </Flex>
  )
}

/** The stake actions of a card. */
export const CardStake: React.FC<{ staking: Staking }> = ({ staking }) => {
  const { t } = useTranslation()
  const { isLoading, approval, isStaked, isFinished, stakedAmount, onStake } = staking

  const renderAction = () => {
    if (isLoading) return <Skeleton width="100%" height="52px" />
    if (approval) {
      return (
        <>
          <ApproveButton approval={approval} />
          <LowBnbBalanceNotice compact mt="4px" />
        </>
      )
    }
    if (!isStaked) {
      return (
        <Button width="100%" disabled={isFinished} onClick={onStake}>
          {t('Stake')}
        </Button>
      )
    }
    return (
      <Flex justifyContent="space-between" alignItems="center">
        <Flex flexDirection="column">{stakedAmount}</Flex>
        <StakeButtons staking={staking} />
      </Flex>
    )
  }

  return (
    <>
      <StakeTitle staking={staking} />
      {renderAction()}
    </>
  )
}

/** The stake actions of a table row's panel. */
export const PanelStake: React.FC<{ staking: Staking; height?: string }> = ({ staking, height }) => {
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()
  const { isLoading, approval, isStaked, isFinished, stakedAmount, onStake } = staking

  if (!account || isLoading) {
    return (
      <ActionContainer $height={height}>
        <ActionTitles>
          <Text fontSize="12px" bold color="textSubtle" textTransform="uppercase">
            {t('Start staking')}
          </Text>
        </ActionTitles>
        <ActionContent>
          {account ? <Skeleton width={180} height="32px" marginTop={14} /> : <ConnectWalletButton width="100%" />}
        </ActionContent>
      </ActionContainer>
    )
  }

  if (approval) {
    return (
      // The low-BNB line under the button needs more room than the fixed height gives.
      <ActionContainer $height="auto">
        <ActionTitles>
          <StakeTitle staking={staking} />
        </ActionTitles>
        <ActionContent>
          <ApproveButton approval={approval} variant="secondary" />
        </ActionContent>
        <LowBnbBalanceNotice compact mt="4px" />
      </ActionContainer>
    )
  }

  return (
    <ActionContainer $height={height}>
      <ActionTitles>
        <StakeTitle staking={staking} />
      </ActionTitles>
      <ActionContent>
        {isStaked ? (
          <>
            <Flex flex="1" pt="16px" flexDirection="column" alignSelf="flex-start">
              {stakedAmount}
            </Flex>
            <StakeButtons staking={staking} />
          </>
        ) : (
          <Button width="100%" onClick={onStake} variant="secondary" disabled={isFinished}>
            {t('Stake')}
          </Button>
        )}
      </ActionContent>
    </ActionContainer>
  )
}
