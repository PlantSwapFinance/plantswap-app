import React from 'react'
import { TokenPairImage, TokenTrippleImage } from 'components/TokenImage'
import { VerticalGarden } from 'state/types'
import { earnsPlant } from '../helpers'

const GardenImage: React.FC<{ verticalGarden: VerticalGarden; size: number }> = ({ verticalGarden, size }) => {
  const { stakingToken, stakingRewardToken, verticalEarningToken } = verticalGarden
  const imageProps = {
    primaryToken: stakingToken,
    secondaryToken: stakingRewardToken,
    width: size,
    height: size,
  }
  return earnsPlant(verticalGarden) ? (
    <TokenTrippleImage {...imageProps} thirdToken={verticalEarningToken} />
  ) : (
    <TokenPairImage {...imageProps} />
  )
}

export default GardenImage
