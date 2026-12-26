import React from 'react'
import { CollectiblesFarmCategory, VerticalGardenCategory } from 'config/constants/types'
import { BinanceTag, CafeswapTag, CommunityTag, CoreTag, GoosefinanceTag, PancakeswapTag } from 'components/Tags'

// The two enums hold the same values.
const tags = {
  [VerticalGardenCategory.BINANCE]: BinanceTag,
  [VerticalGardenCategory.CORE]: CoreTag,
  [VerticalGardenCategory.COMMUNITY]: CommunityTag,
  [VerticalGardenCategory.CAFE]: CafeswapTag,
  [VerticalGardenCategory.PANCAKE]: PancakeswapTag,
  [VerticalGardenCategory.GOOSE]: GoosefinanceTag,
}

const CategoryTag: React.FC<{ category: VerticalGardenCategory | CollectiblesFarmCategory }> = ({ category }) => {
  const Tag = tags[category]
  return Tag ? <Tag /> : null
}

export default CategoryTag
