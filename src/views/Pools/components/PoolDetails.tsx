import React from 'react'
import { Flex, Link, Skeleton, Text, TimerIcon } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import Balance from 'components/Balance'
import { AmountRow, DetailRow, HelpTooltip, PoolLinks } from 'components/PoolList/details'
import { CompoundingPoolTag, ManualPoolTag } from 'components/Tags'
import { useBlock } from 'state/block/hooks'
import { Pool } from 'state/types'
import { getBscScanLink } from 'utils'
import { getAddress, getPlantVaultAddress } from 'utils/addressHelpers'
import { getBalanceNumber, getFullDisplayBalance } from 'utils/formatBalance'
import { getPoolBlockInfo } from '../helpers'

/** Says whether the pool compounds on its own. */
export const PoolTypeTag: React.FC<{ pool: Pool }> = ({ pool: { isAutoVault } }) => {
  const { t } = useTranslation()
  return (
    <Flex alignItems="center">
      {isAutoVault ? <CompoundingPoolTag /> : <ManualPoolTag />}
      <HelpTooltip>
        {isAutoVault
          ? t('Any funds you stake in this pool will be automagically harvested and restaked (compounded) for you.')
          : t('You must harvest and compound your earnings from this pool manually.')}
      </HelpTooltip>
    </Flex>
  )
}

interface PoolDetailsProps {
  pool: Pool
  account: string
  small?: boolean
  showTotalStaked?: boolean
}

/** The rows and links in the foot of a pool's card and in its row's panel. */
const PoolDetails: React.FC<PoolDetailsProps> = ({ pool, account, small = false, showTotalStaked = true }) => {
  const { t } = useTranslation()
  const { currentBlock } = useBlock()
  const { stakingToken, earningToken, totalStaked, startBlock, endBlock, stakingLimit, contractAddress, isAutoVault } =
    pool
  const { shouldShowBlockCountdown, blocksUntilStart, blocksRemaining, hasPoolStarted, blocksToDisplay } =
    getPoolBlockInfo(pool, currentBlock)

  return (
    <>
      {showTotalStaked && (
        <AmountRow
          small={small}
          label={t('Total staked')}
          value={getBalanceNumber(totalStaked, stakingToken.decimals)}
          unit={` ${stakingToken.symbol}`}
          tooltip={t('Total amount of %symbol% staked in this pool', { symbol: stakingToken.symbol })}
        />
      )}
      {stakingLimit.gt(0) && (
        <DetailRow small={small} label={t('Max. stake per user')}>
          <Text small={small}>
            {`${getFullDisplayBalance(stakingLimit, stakingToken.decimals, 0)} ${stakingToken.symbol}`}
          </Text>
        </DetailRow>
      )}
      {shouldShowBlockCountdown && (
        <DetailRow
          small={small}
          label={hasPoolStarted ? t('Ends in') : t('Starts in')}
          isLoading={!blocksRemaining && !blocksUntilStart}
        >
          <Link external href={getBscScanLink(hasPoolStarted ? endBlock : startBlock, 'countdown')}>
            <Balance small={small} value={blocksToDisplay} decimals={0} color="primary" />
            <Text small={small} ml="4px" color="primary" textTransform="lowercase">
              {t('Blocks')}
            </Text>
            <TimerIcon ml="4px" color="primary" />
          </Link>
        </DetailRow>
      )}
      <PoolLinks
        account={account}
        token={earningToken}
        contractAddress={isAutoVault ? getPlantVaultAddress() : getAddress(contractAddress)}
        walletTokens={[earningToken]}
        small={small}
      />
    </>
  )
}

/** The blocks left, in a table cell. */
export const BlocksLeft: React.FC<{ pool: Pool }> = ({ pool }) => {
  const { t } = useTranslation()
  const { currentBlock } = useBlock()
  const { sousId, totalStaked, startBlock, endBlock, isFinished } = pool
  const { shouldShowBlockCountdown, blocksUntilStart, blocksRemaining, hasPoolStarted, blocksToDisplay } =
    getPoolBlockInfo(pool, currentBlock)

  // A bit hacky way to determine if public data is loading relying on totalStaked
  // Opted to go for this since we don't really need a separate publicDataLoaded flag
  // anywhere else
  const isLoadingPublicData = !totalStaked.gt(0) || !currentBlock || (!blocksRemaining && !blocksUntilStart)
  if (isLoadingPublicData && sousId !== 0 && !isFinished) return <Skeleton width="80px" height="16px" />
  if (!shouldShowBlockCountdown) return <Text>-</Text>

  return (
    <Flex alignItems="center">
      <Flex flex="1.3">
        <Balance fontSize="16px" value={blocksToDisplay} decimals={0} />
        <Text ml="4px" textTransform="lowercase">
          {t('Blocks')}
        </Text>
      </Flex>
      <Flex flex="1">
        <Link
          external
          href={getBscScanLink(hasPoolStarted ? endBlock : startBlock, 'countdown')}
          onClick={(e) => e.stopPropagation()}
        >
          <TimerIcon ml="4px" />
        </Link>
      </Flex>
    </Flex>
  )
}

export default PoolDetails
