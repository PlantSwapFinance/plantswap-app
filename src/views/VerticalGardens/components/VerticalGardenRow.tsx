import React from 'react'
import { Flex, useMatchBreakpoints } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import ActionPanel, { ActionContainer } from 'components/PoolList/ActionPanel'
import CategoryTag from 'components/PoolList/CategoryTag'
import { AprCell, EarningsCell, NameCell, TotalStakedCell } from 'components/PoolList/cells'
import { DetailRow, HelpTooltip } from 'components/PoolList/details'
import { PoolTableRow } from 'components/PoolList/PoolTable'
import { PanelStake } from 'components/PoolList/staking'
import { VerticalGarden } from 'state/types'
import { getBalanceNumber } from 'utils/formatBalance'
import { earnsPlant, getTitles, isStaked } from '../helpers'
import useVerticalGardenEarnings from '../hooks/useVerticalGardenEarnings'
import useVerticalGardenStaking from '../hooks/useVerticalGardenStaking'
import { PlantApr, RewardApr } from './GardenApr'
import { GardenLinks, GardenTotalStaked } from './GardenDetails'
import GardenHarvest from './GardenHarvest'
import GardenImage from './GardenImage'

/** Room for the two rewards of a garden. */
const PANEL_HEIGHT = '180px'

interface VerticalGardenPanelProps {
  verticalGarden: VerticalGarden
  account: string
  expanded: boolean
}

const VerticalGardenPanel: React.FC<VerticalGardenPanelProps> = ({ verticalGarden, account, expanded }) => {
  const { t } = useTranslation()
  const { isXs, isSm, isMd } = useMatchBreakpoints()
  const staking = useVerticalGardenStaking(verticalGarden)
  const { stakingToken, stakingRewardToken, verticalEarningToken, verticalGardenCategory, emergencyWithdrawOnly } =
    verticalGarden

  return (
    <ActionPanel
      expanded={expanded}
      info={
        <>
          {(isXs || isSm) && (
            <>
              {earnsPlant(verticalGarden) && (
                <DetailRow label={`${verticalEarningToken.symbol} ${t('APR')}`}>
                  <PlantApr verticalGarden={verticalGarden} />
                </DetailRow>
              )}
              <DetailRow label={`${stakingRewardToken.symbol} ${t('APR')}`}>
                <RewardApr verticalGarden={verticalGarden} />
              </DetailRow>
            </>
          )}
          {(isXs || isSm || isMd) && <GardenTotalStaked verticalGarden={verticalGarden} />}
          <GardenLinks verticalGarden={verticalGarden} account={account} />
          <Flex alignItems="center">
            <CategoryTag category={verticalGardenCategory} />
            <HelpTooltip>
              {emergencyWithdrawOnly
                ? t(
                    'Normal withdrawals and harvests no longer work in this garden. Unstaking returns your %symbol% and gives up the pending rewards.',
                    { symbol: stakingToken.symbol },
                  )
                : t('You must harvest and compound your earnings from this vertical garden.')}
            </HelpTooltip>
          </Flex>
        </>
      }
    >
      <ActionContainer $height={PANEL_HEIGHT}>
        <GardenHarvest verticalGarden={verticalGarden} />
      </ActionContainer>
      <PanelStake staking={staking} height={PANEL_HEIGHT} />
    </ActionPanel>
  )
}

interface VerticalGardenRowProps {
  verticalGarden: VerticalGarden
  account: string
  userDataLoaded: boolean
}

const VerticalGardenRow: React.FC<VerticalGardenRowProps> = ({ verticalGarden, account, userDataLoaded }) => {
  const { t } = useTranslation()
  const { isXs, isSm, isLg, isXl } = useMatchBreakpoints()
  const { stakingToken, stakingRewardToken, verticalEarningToken, totalStaked, isFinished } = verticalGarden
  const { reward, plant } = useVerticalGardenEarnings(verticalGarden)
  const withPlant = earnsPlant(verticalGarden)
  const isLoading = Boolean(account) && !userDataLoaded
  const showIcon = !isXs && !isSm

  return (
    <PoolTableRow
      renderPanel={(expanded) => (
        <VerticalGardenPanel verticalGarden={verticalGarden} account={account} expanded={expanded} />
      )}
    >
      <NameCell
        image={<GardenImage verticalGarden={verticalGarden} size={48} />}
        {...getTitles(verticalGarden, t)}
        isStaked={isStaked(verticalGarden)}
        isFinished={isFinished}
      />
      <EarningsCell
        label={`🌱${t('%asset% Earned', { asset: verticalEarningToken.symbol })}`}
        earnings={plant.earnings}
        isLoading={isLoading}
        harvestModal={withPlant ? plant.harvestModal : undefined}
      />
      <EarningsCell
        label={t('%asset% Earned', { asset: stakingRewardToken.symbol })}
        earnings={reward.earnings}
        isLoading={isLoading}
        harvestModal={reward.harvestModal}
      />
      <AprCell label={`🌱${verticalEarningToken.symbol} ${t('APR')}`}>
        <PlantApr verticalGarden={verticalGarden} showIcon={showIcon} />
      </AprCell>
      <AprCell label={`${stakingRewardToken.symbol} ${t('APR')}`}>
        <RewardApr verticalGarden={verticalGarden} showIcon={showIcon} />
      </AprCell>
      {(isLg || isXl) && (
        <TotalStakedCell
          label={t('Total staked')}
          amount={totalStaked === undefined ? undefined : getBalanceNumber(totalStaked, stakingToken.decimals)}
          symbol={stakingToken.symbol}
        />
      )}
    </PoolTableRow>
  )
}

export default VerticalGardenRow
