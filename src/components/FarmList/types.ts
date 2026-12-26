import BigNumber from 'bignumber.js'
import { Farm } from 'state/types'

/**
 * A pool of the MasterGardener with its yield. `isTokenOnly` tells the two sorts apart:
 * a farm stakes the LP token of a pair, a garden stakes a single token.
 */
export interface FarmWithStakedValue extends Farm {
  /** PLANT rewards, in %. Null when it cannot be computed, undefined until the farm has loaded. */
  apr?: number | null
  /** Trading fees of the pair, in %. */
  lpRewardsApr?: number
  /** In USD. */
  liquidity?: BigNumber
}

export type FarmListTab = 'live' | 'finished' | 'archived'

export type FarmSortOption = 'hot' | 'apr' | 'multiplier' | 'earned' | 'liquidity'
