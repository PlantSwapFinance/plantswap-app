/**
 * What the green on the foundation planet stands for. No three.js here: the
 * page prints the same numbers as the scene draws.
 */

/** Each edge of an icosahedron is cut in this many parts, which gives 20 x 12 x 12 facets. */
export const FACET_DIVISIONS = 12
export const FACET_COUNT = 20 * FACET_DIVISIONS ** 2
/** The rest is water, which never turns green and stands for nothing. */
export const LAND_FACET_COUNT = 2000

/** Dollars the land stands for once all of it is green, until donations outgrow it. */
const FIRST_LAND_USD = 100_000

export interface PlanetScale {
  /** Dollars one facet stands for. */
  facetUsd: number
  /** Dollars the land stands for once all of it is green. */
  landUsd: number
}

/** Rounded to whole facets. The smallest donation still gets one, so every donation has a patch. */
export const getFacetCount = (amountUsd: number, facetUsd: number): number =>
  Math.max(1, Math.round(amountUsd / facetUsd))

/** 100k, 200k, 500k, 1M, 2M, 5M... */
const getLandUsd = (step: number): number => FIRST_LAND_USD * [1, 2, 5][step % 3] * 10 ** Math.floor(step / 3)

/** The first scale on which every donation fits. It only changes once the land would be full. */
export const getPlanetScale = (amountsUsd: number[]): PlanetScale => {
  for (let step = 0; ; step++) {
    const landUsd = getLandUsd(step)
    const facetUsd = landUsd / LAND_FACET_COUNT
    const facets = amountsUsd.reduce((sum, amount) => sum + getFacetCount(amount, facetUsd), 0)
    // More donations than facets cannot fit on any scale.
    if (facets <= LAND_FACET_COUNT || amountsUsd.length > LAND_FACET_COUNT) return { facetUsd, landUsd }
  }
}
