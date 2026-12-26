import React from 'react'
import { Text, useMatchBreakpoints } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import ActionPanel from 'components/PoolList/ActionPanel'
import { AprCell, EarningsCell, NameCell, TotalStakedCell, WideCell } from 'components/PoolList/cells'
import { DetailRow } from 'components/PoolList/details'
import { PoolTableRow } from 'components/PoolList/PoolTable'
import { ActionTitle, PanelStake } from 'components/PoolList/staking'
import StakingHarvestActionPanel from 'components/StakingHarvestActionPanel'
import { TokenPairImage } from 'components/TokenImage'
import { useBlock } from 'state/block/hooks'
import { Pool } from 'state/types'
import { getBalanceNumber } from 'utils/formatBalance'
import { getPoolBlockInfo, getPoolEarnings, getPoolTitles } from '../helpers'
import usePoolStaking from '../hooks/usePoolStaking'
import CollectModal from './CollectModal'
import PoolApr from './PoolApr'
import PoolDetails, { BlocksLeft, PoolTypeTag } from './PoolDetails'

interface PoolRowProps {
  pool: Pool
  account: string
  userDataLoaded: boolean
}

const PoolPanel: React.FC<PoolRowProps & { expanded: boolean }> = ({ pool, account, userDataLoaded, expanded }) => {
  const { t } = useTranslation()
  const { isXs, isSm, isMd } = useMatchBreakpoints()
  const { sousId, earningToken, earningTokenPrice, isAutoVault } = pool
  const staking = usePoolStaking(pool)

  return (
    <ActionPanel
      expanded={expanded}
      info={
        <>
          {(isXs || isSm) && (
            <DetailRow label={isAutoVault ? t('APY') : t('APR')}>
              <PoolApr pool={pool} />
            </DetailRow>
          )}
          <PoolDetails pool={pool} account={account} showTotalStaked={isXs || isSm || isMd} />
          <PoolTypeTag pool={pool} />
        </>
      }
    >
      {(isXs || isSm) && sousId === 0 && (
        <Text mt="4px" mb="16px" color="textSubtle">
          {getPoolTitles(pool, t).subtitle}
        </Text>
      )}
      <StakingHarvestActionPanel
        earnings={getPoolEarnings(pool).raw}
        earningsToken={earningToken}
        earningsTokenPrice={earningTokenPrice}
        isCompoundPool={sousId === 0}
        userDataLoaded={userDataLoaded}
        collectModalNode={<CollectModal pool={pool} />}
        title={
          isAutoVault ? (
            <Text fontSize="12px" bold color="secondary" as="span" textTransform="uppercase">
              {t('Recent PLANT profit')}
            </Text>
          ) : (
            <ActionTitle highlighted={earningToken.symbol}>{t('Earned')}</ActionTitle>
          )
        }
      />
      <PanelStake staking={staking} />
    </ActionPanel>
  )
}

const PoolRow: React.FC<PoolRowProps> = ({ pool, account, userDataLoaded }) => {
  const { t } = useTranslation()
  const { isXs, isSm, isLg, isXl } = useMatchBreakpoints()
  const { currentBlock } = useBlock()
  const { sousId, stakingToken, earningToken, totalStaked, isFinished, isAutoVault, userData } = pool
  const { hasPoolStarted, shouldShowBlockCountdown } = getPoolBlockInfo(pool, currentBlock)
  const { title, subtitle } = getPoolTitles(pool, t)

  return (
    <PoolTableRow
      renderPanel={(expanded) => (
        <PoolPanel pool={pool} account={account} userDataLoaded={userDataLoaded} expanded={expanded} />
      )}
    >
      <NameCell
        image={<TokenPairImage primaryToken={earningToken} secondaryToken={stakingToken} width={40} height={40} />}
        title={title}
        subtitle={sousId === 0 && (isXs || isSm) ? undefined : subtitle}
        isStaked={userData.stakedBalance.gt(0)}
        isFinished={isFinished}
      />
      <EarningsCell
        label={t('%asset% Earned', { asset: earningToken.symbol })}
        earnings={getPoolEarnings(pool)}
        isLoading={Boolean(account) && !userDataLoaded}
        harvestModal={<CollectModal pool={pool} />}
      />
      <AprCell label={isAutoVault ? t('APY') : t('APR')}>
        <PoolApr pool={pool} showIcon={!isXs && !isSm} />
      </AprCell>
      {(isLg || isXl) && (
        <TotalStakedCell
          label={t('Total staked')}
          amount={getBalanceNumber(totalStaked, stakingToken.decimals)}
          symbol={stakingToken.symbol}
        />
      )}
      {isXl && (
        <WideCell label={hasPoolStarted || !shouldShowBlockCountdown ? t('Ends in') : t('Starts in')}>
          <BlocksLeft pool={pool} />
        </WideCell>
      )}
    </PoolTableRow>
  )
}

export default PoolRow
