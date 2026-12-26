import React from 'react'
import { TokenImage, TokenPairImage } from 'components/TokenImage'
import { Farm } from 'state/types'

/** Both tokens of a farm's pair, or the single token of a garden. */
const FarmTokenImage: React.FC<{ farm: Farm; size: number }> = ({ farm, size }) =>
  farm.isTokenOnly ? (
    <TokenImage token={farm.token} width={size} height={size} />
  ) : (
    <TokenPairImage
      variant="inverted"
      primaryToken={farm.token}
      secondaryToken={farm.quoteToken}
      width={size}
      height={size}
    />
  )

export default FarmTokenImage
