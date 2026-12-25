import type { Donation } from 'config/constants/donations'
import { PlanetScale, getFacetCount, getPlanetScale } from './scale'

export interface PlanetData {
  /** Oldest first: the order in which patches are placed and grow. */
  donations: Donation[]
  /** Size of the patch of each donation, in facets. */
  facetCounts: number[]
  totalUsd: number
  scale: PlanetScale
}

/** Everything the planet and the text around it show, from the donations alone. */
export const getPlanetData = (donations: Donation[]): PlanetData => {
  const oldestFirst = [...donations].sort((a, b) => a.date.localeCompare(b.date))
  const amounts = oldestFirst.map(({ amountUsd }) => amountUsd)
  const scale = getPlanetScale(amounts)
  return {
    donations: oldestFirst,
    facetCounts: amounts.map((amount) => getFacetCount(amount, scale.facetUsd)),
    totalUsd: amounts.reduce((sum, amount) => sum + amount, 0),
    scale,
  }
}
