/**
 * What the green on the foundation planet stands for. No three.js here: the
 * page prints the same numbers as the scene draws.
 */

/** Each edge of an icosahedron is cut in this many parts, which gives 20 x 10 x 10 facets. */
export const FACET_DIVISIONS = 10
export const FACET_COUNT = 20 * FACET_DIVISIONS ** 2

/** Dollars a fully green planet stands for, until donations outgrow it. */
const FIRST_PLANET_USD = 100_000

export interface PlanetScale {
  /** Dollars one facet stands for. */
  facetUsd: number
  /** Dollars a fully green planet stands for. */
  planetUsd: number
}

/** Rounded to whole facets. The smallest donation still gets one, so every donation has a patch. */
export const getFacetCount = (amountUsd: number, facetUsd: number): number =>
  Math.max(1, Math.round(amountUsd / facetUsd))

/** 100k, 200k, 500k, 1M, 2M, 5M... */
const getPlanetUsd = (step: number): number => FIRST_PLANET_USD * [1, 2, 5][step % 3] * 10 ** Math.floor(step / 3)

/** The first scale on which every donation fits. It only changes once the planet would be full. */
export const getPlanetScale = (amountsUsd: number[]): PlanetScale => {
  for (let step = 0; ; step++) {
    const planetUsd = getPlanetUsd(step)
    const facetUsd = planetUsd / FACET_COUNT
    const facets = amountsUsd.reduce((sum, amount) => sum + getFacetCount(amount, facetUsd), 0)
    // More donations than facets cannot fit on any scale.
    if (facets <= FACET_COUNT || amountsUsd.length > FACET_COUNT) return { facetUsd, planetUsd }
  }
}
