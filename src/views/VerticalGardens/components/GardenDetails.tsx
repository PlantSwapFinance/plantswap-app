import React from 'react'
import { useTranslation } from 'contexts/Localization'
import { AmountRow, PoolLinks } from 'components/PoolList/details'
import UpdateRewardRows from 'components/PoolList/UpdateRewardRows'
import { VerticalGarden } from 'state/types'
import { getAddress } from 'utils/addressHelpers'
import { getBalanceNumber } from 'utils/formatBalance'
import { earnsPlant } from '../helpers'
import useUpdateVerticalGarden from '../hooks/useUpdateVerticalGarden'
import useVerticalGardenPrices from '../hooks/useVerticalGardenPrices'

interface GardenDetailsProps {
  verticalGarden: VerticalGarden
  account: string
}

export const GardenTotalStaked: React.FC<{ verticalGarden: VerticalGarden; small?: boolean }> = ({
  verticalGarden: { totalStaked, stakingToken },
  small,
}) => {
  const { t } = useTranslation()
  return (
    <AmountRow
      small={small}
      label={t('Total staked')}
      value={getBalanceNumber(totalStaked, stakingToken.decimals)}
      unit={` ${stakingToken.symbol}`}
      isLoading={totalStaked === undefined}
      tooltip={t('Total amount of %symbol% staked in this vertical garden', { symbol: stakingToken.symbol })}
    />
  )
}

export const GardenLinks: React.FC<GardenDetailsProps & { small?: boolean }> = ({ verticalGarden, account, small }) => {
  const { stakingRewardToken, verticalEarningToken, verticalGardenContractAddress } = verticalGarden
  return (
    <PoolLinks
      account={account}
      token={stakingRewardToken}
      contractAddress={getAddress(verticalGardenContractAddress)}
      walletTokens={earnsPlant(verticalGarden) ? [stakingRewardToken, verticalEarningToken] : [stakingRewardToken]}
      small={small}
    />
  )
}

/** The rows in the foot of a garden's card. */
const GardenDetails: React.FC<GardenDetailsProps> = ({ verticalGarden, account }) => {
  const { t } = useTranslation()
  const { onUpdate } = useUpdateVerticalGarden(verticalGarden.vgId)
  const { stakingTokenPrice } = useVerticalGardenPrices(verticalGarden)
  const {
    stakingToken,
    stakingRewardToken,
    verticalEarningToken,
    totalStaked,
    depositFee = 0,
    rewardCut = 0,
    lastRewardUpdateBlock,
    totalPendingStakedRewardToSplit,
    totalPendingPlantRewardToSplit,
    pendingStakedInStakedMasterChef,
    pendingPlantInPlantMasterGardener,
    userData,
    emergencyWithdrawOnly,
  } = verticalGarden
  const isLoading = totalStaked === undefined

  const pendingReward =
    getBalanceNumber(totalPendingStakedRewardToSplit, stakingRewardToken.decimals) +
    getBalanceNumber(pendingStakedInStakedMasterChef, stakingRewardToken.decimals)
  const pendingPlant =
    getBalanceNumber(totalPendingPlantRewardToSplit, verticalEarningToken.decimals) +
    getBalanceNumber(pendingPlantInPlantMasterGardener, verticalEarningToken.decimals)
  const compounded = getBalanceNumber(userData?.compoundedReward, stakingRewardToken.decimals)
  const harvested = [
    { token: verticalEarningToken, amount: getBalanceNumber(userData?.harvestedPlant, verticalEarningToken.decimals) },
    { token: stakingRewardToken, amount: getBalanceNumber(userData?.harvestedReward, stakingRewardToken.decimals) },
  ].filter(({ amount }) => amount > 0)

  return (
    <>
      <GardenTotalStaked verticalGarden={verticalGarden} small />
      {stakingTokenPrice > 0 && (
        <AmountRow
          small
          value={getBalanceNumber(totalStaked, stakingToken.decimals) * stakingTokenPrice}
          prefix="~"
          unit=" USD"
          isLoading={isLoading}
        />
      )}
      <AmountRow small label={t('Deposit fee')} value={depositFee / 100} decimals={2} unit=" %" />
      <AmountRow
        small
        label={t('Reward cut')}
        value={rewardCut / 100}
        decimals={2}
        unit=" %"
        tooltip={
          <div>
            {t('The reward cut is already factor in the apy and pending reward.')}
            <br />
            <br />
            {t('Usage of the reward cut')}
            <br />
            <br />
            {t('50% is use to buy PLANT token and burn them')}
            <br />
            {t('50% is send to the Development Fund to help ecological non profit')}
          </div>
        }
      />
      <AmountRow
        small
        label={t('Total reward pending distribution')}
        value={pendingReward}
        decimals={3}
        unit={` ${stakingRewardToken.symbol}`}
        isLoading={isLoading}
      />
      <AmountRow
        small
        value={pendingPlant}
        decimals={3}
        unit={` ${verticalEarningToken.symbol}`}
        isLoading={isLoading}
      />
      {compounded > 0 && (
        <AmountRow
          small
          label={t('You previously compounded')}
          value={compounded}
          decimals={4}
          unit={` ${stakingRewardToken.symbol}`}
        />
      )}
      {harvested.map(({ token, amount }, index) => (
        <AmountRow
          key={token.symbol}
          small
          label={index === 0 ? t('You previously harvested') : undefined}
          value={amount}
          decimals={4}
          unit={` ${token.symbol}`}
        />
      ))}
      {/* An update of these gardens reverts, or blocks the withdrawals for days. */}
      {!emergencyWithdrawOnly && (
        <UpdateRewardRows
          account={account}
          lastUpdateBlock={lastRewardUpdateBlock}
          automaticUpdates={t('Deposit, Withdraw, Harvest and Compound trigger automatically the update.')}
          onUpdate={onUpdate}
        />
      )}
      <GardenLinks verticalGarden={verticalGarden} account={account} small />
    </>
  )
}

export default GardenDetails
