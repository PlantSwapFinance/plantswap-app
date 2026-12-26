import React from 'react'
import styled from 'styled-components'
import { Button, Flex, Heading, Skeleton, useModal } from '@plantswap/uikit'
import BigNumber from 'bignumber.js'
import { Token } from 'config/constants/types'
import { toSafeBigNumber } from 'utils/formatBalance'
import { useTranslation } from 'contexts/Localization'
import EarningsAmount from 'components/HarvestActionsBase/EarningsAmount'
import useActiveWeb3React from 'hooks/useActiveWeb3React'

// NOTE: ActionContainer / ActionTitles / ActionContent are intentionally redefined here
// (byte-identical to views/Pools/components/PoolsTable/ActionPanel/styles.ts) so this
// shared panel can be used by Pools, Vertical Gardens, and Collectibles Farms without
// crossing view boundaries. If the per-view styles ever change, update them here too.
const ActionContainer = styled.div`
  padding: 16px;
  border: 2px solid ${({ theme }) => theme.colors.input};
  border-radius: 16px;
  flex-grow: 1;
  flex-basis: 0;
  margin-bottom: 16px;

  ${({ theme }) => theme.mediaQueries.sm} {
    margin-left: 12px;
    margin-right: 12px;
    margin-bottom: 0;
    height: 130px;
    max-height: 130px;
  }

  ${({ theme }) => theme.mediaQueries.xl} {
    margin-left: 32px;
    margin-right: 0;
    margin-bottom: 0;
    height: 130px;
    max-height: 130px;
  }
`

const ActionTitles = styled.div`
  font-weight: 600;
  font-size: 12px;
`

const ActionContent = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
`

interface StakingHarvestActionPanelProps {
  earnings: BigNumber
  earningsToken: Token
  /** USD price; callers may pass number, BigNumber, or undefined while prices load. */
  earningsTokenPrice: number | BigNumber | undefined
  isCompoundPool: boolean
  userDataLoaded: boolean
  collectModalNode: React.ReactNode
  title: React.ReactNode
  hideButton?: boolean
  wrapInContainer?: boolean
}

const StakingHarvestActionPanel: React.FC<StakingHarvestActionPanelProps> = ({
  earnings,
  earningsToken,
  earningsTokenPrice,
  isCompoundPool,
  userDataLoaded,
  collectModalNode,
  title,
  hideButton = false,
  wrapInContainer = true,
}) => {
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()

  const hasEarnings = toSafeBigNumber(earnings).gt(0)
  const buttonLabel = isCompoundPool ? t('Collect') : t('Harvest')

  const [onPresentCollect] = useModal(collectModalNode ?? null)

  const renderContent = () => {
    if (!account && !hideButton) {
      return (
        <>
          <Heading>0</Heading>
          <Button disabled>{buttonLabel}</Button>
        </>
      )
    }
    if (!userDataLoaded) {
      return <Skeleton width={180} height="32px" marginTop={14} />
    }
    return (
      <>
        <Flex flex="1" pt="16px" flexDirection="column" alignSelf="flex-start">
          <EarningsAmount earnings={earnings} token={earningsToken} tokenPrice={earningsTokenPrice} />
        </Flex>
        {!hideButton && (
          <Button disabled={!hasEarnings} onClick={onPresentCollect}>
            {buttonLabel}
          </Button>
        )}
      </>
    )
  }

  const body = (
    <>
      <ActionTitles>{title}</ActionTitles>
      <ActionContent>{renderContent()}</ActionContent>
    </>
  )

  return wrapInContainer ? <ActionContainer>{body}</ActionContainer> : body
}

export default StakingHarvestActionPanel
