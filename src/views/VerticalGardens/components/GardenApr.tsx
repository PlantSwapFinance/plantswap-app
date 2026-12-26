import React from 'react'
import TokenApr, { TokenAprProps } from 'components/PoolList/TokenApr'
import { VerticalGarden } from 'state/types'
import useVerticalGardenPrices from '../hooks/useVerticalGardenPrices'

interface GardenAprProps extends Pick<TokenAprProps, 'bold' | 'showIcon'> {
  verticalGarden: VerticalGarden
}

/** The APR paid in the garden's reward token. */
export const RewardApr: React.FC<GardenAprProps> = ({ verticalGarden, ...props }) => {
  const { isFinished, stakingToken, stakingRewardToken } = verticalGarden
  const { rewardTokenApr, rewardTokenPrice } = useVerticalGardenPrices(verticalGarden)
  const apr = rewardTokenApr.toNumber()

  return (
    <TokenApr
      apr={apr}
      isFinished={isFinished}
      isLoading={!apr}
      token={stakingRewardToken}
      tokenPrice={rewardTokenPrice}
      buyToken={stakingToken}
      {...props}
    />
  )
}

/** The APR paid in PLANT. */
export const PlantApr: React.FC<GardenAprProps> = ({ verticalGarden, ...props }) => {
  const { isFinished, verticalEarningToken, plantPerBlock } = verticalGarden
  const { plantTokenApr, plantPrice } = useVerticalGardenPrices(verticalGarden)

  return (
    <TokenApr
      apr={plantTokenApr.toNumber()}
      isFinished={isFinished}
      isLoading={plantPerBlock === undefined}
      token={verticalEarningToken}
      tokenPrice={plantPrice}
      buyToken={verticalEarningToken}
      {...props}
    />
  )
}
