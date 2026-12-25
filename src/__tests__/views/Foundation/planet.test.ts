import donations, { Donation } from 'config/constants/donations'
import { getPlanetData } from 'views/Foundation/planet/donationPatches'
import { Patch, getPatchRadius, getPatches } from 'views/Foundation/planet/patches'
import {
  createFacets,
  createPlanetSurface,
  getFacetCenters,
  getFacetGrowth,
} from 'views/Foundation/planet/planetGeometry'
import { getPlants } from 'views/Foundation/planet/plants'
import { MAX_PITCH, getTurnTo } from 'views/Foundation/planet/rotation'
import { FACET_COUNT, getFacetCount, getPlanetScale } from 'views/Foundation/planet/scale'

const centers = getFacetCenters(createFacets())

const donate = (amountUsd: number, date: string): Donation => ({
  amountUsd,
  date,
  recipient: 'Test',
  chain: 'Ethereum',
  txUrl: `https://etherscan.io/tx/${date}`,
})

/** The corners of each facet, by place. */
const facetCorners = (() => {
  const { position } = createFacets().attributes
  return centers.map((_, facet) =>
    [0, 1, 2].map((i) =>
      [position.getX(facet * 3 + i), position.getY(facet * 3 + i), position.getZ(facet * 3 + i)]
        .map((value) => Math.round(value * 1e4))
        .join(),
    ),
  )
})()

describe('scale', () => {
  it('draws as many facets as the scale counts on', () => {
    expect(centers).toHaveLength(FACET_COUNT)
  })

  it('starts at $50 a facet', () => {
    expect(getPlanetScale([250, 4200])).toEqual({ facetUsd: 50, planetUsd: 100_000 })
  })

  it('only grows once the donations no longer fit', () => {
    expect(getPlanetScale([100_000]).planetUsd).toBe(100_000)
    expect(getPlanetScale([100_000, 50]).planetUsd).toBe(200_000)
    expect(getPlanetScale([450_000]).planetUsd).toBe(500_000)
    expect(getPlanetScale([3_000_000]).planetUsd).toBe(5_000_000)
  })

  it('gives the smallest donation a facet', () => {
    expect(getFacetCount(1, 50)).toBe(1)
  })
})

describe('patches of the published donations', () => {
  const data = getPlanetData(donations)
  const patches = getPatches(data.facetCounts, centers)

  it('has one patch per donation, sized by its amount', () => {
    expect(patches).toHaveLength(donations.length)
    patches.forEach((patch, i) => {
      expect(patch.facets).toHaveLength(getFacetCount(data.donations[i].amountUsd, data.scale.facetUsd))
    })
  })

  it('adds up to the total donated', () => {
    const total = donations.reduce((sum, { amountUsd }) => sum + amountUsd, 0)
    const facets = patches.reduce((sum, patch) => sum + patch.facets.length, 0)
    expect(data.totalUsd).toBe(total)
    // Rounding is off by at most half a facet per donation, or one for the smallest.
    expect(Math.abs(facets * data.scale.facetUsd - total)).toBeLessThanOrEqual(donations.length * data.scale.facetUsd)
  })

  it('keeps bare ground between patches', () => {
    const owners = new Map<string, number>()
    patches.forEach((patch, i) =>
      patch.facets
        .flatMap((facet) => facetCorners[facet])
        .forEach((corner) => {
          expect(owners.get(corner) ?? i).toBe(i)
          owners.set(corner, i)
        }),
    )
  })

  it('adds a patch for a new donation and leaves the others in place', () => {
    const more = getPlanetData([donate(1500, '2027-01-01T00:00:00.000Z'), ...donations])
    const next = getPatches(more.facetCounts, centers)
    expect(next).toHaveLength(donations.length + 1)
    expect(next.slice(0, -1)).toEqual(patches)
    expect(next[next.length - 1].facets).toHaveLength(30)
  })
})

describe('getPatches', () => {
  const expectNoOverlap = (patches: Patch[]) => {
    const facets = patches.flatMap((patch) => patch.facets)
    expect(new Set(facets).size).toBe(facets.length)
  }

  it('never gives a facet to two donations, even on a crowded planet', () => {
    const counts = Array.from({ length: 40 }, () => 50)
    const patches = getPatches(counts, centers)
    expect(patches.map((patch) => patch.facets.length)).toEqual(counts)
    expectNoOverlap(patches)
  })

  it('handles no donation at all', () => {
    expect(getPatches([], centers)).toEqual([])
  })

  it('measures a patch as a round cap', () => {
    expect(getPatchRadius(FACET_COUNT)).toBeCloseTo(Math.PI)
    expect(getPatchRadius(FACET_COUNT / 2)).toBeCloseTo(Math.PI / 2)
  })
})

describe('planet surface', () => {
  it('knows which patch every facet belongs to', () => {
    const { facetCounts } = getPlanetData(donations)
    const facets = createFacets()
    const { patchOfFacet } = createPlanetSurface(facets, getPatches(facetCounts, getFacetCenters(facets)))
    facetCounts.forEach((count, patch) => {
      expect(patchOfFacet.filter((owner) => owner === patch)).toHaveLength(count)
    })
  })

  it('grows a patch from its middle until all of it is green', () => {
    expect(getFacetGrowth(0, 10, 0)).toBe(0)
    expect(getFacetGrowth(0, 10, 0.5)).toBeGreaterThan(getFacetGrowth(9, 10, 0.5))
    expect(getFacetGrowth(9, 10, 1)).toBe(1)
  })
})

describe('trees', () => {
  const { facetCounts } = getPlanetData(donations)
  const patches = getPatches(facetCounts, centers)
  const surface = createPlanetSurface(createFacets(), patches)
  const plants = getPlants(surface, patches)

  it('only stand on the green ground of their own patch', () => {
    plants.forEach(({ matrix, patch }) => {
      const [x, y, z] = matrix.elements.slice(12, 15)
      const closeness = centers.map((center) => center[0] * x + center[1] * y + center[2] * z)
      expect(surface.patchOfFacet[closeness.indexOf(Math.max(...closeness))]).toBe(patch)
    })
  })

  it('leave no donation without one', () => {
    expect(new Set(plants.map(({ patch }) => patch)).size).toBe(donations.length)
  })

  it('cannot be read as a count: their number per facet varies', () => {
    const perFacet = patches.flatMap((patch, i) =>
      patch.facets.map((_, order) => plants.filter((plant) => plant.patch === i && plant.order === order).length),
    )
    expect(new Set(perFacet).size).toBeGreaterThan(2)
  })
})

describe('turning to a patch', () => {
  it('takes the short way round', () => {
    const { yaw } = getTurnTo([1, 0, 0], { yaw: 4 * Math.PI, pitch: 0 })
    expect(yaw).toBeCloseTo(3.5 * Math.PI)
  })

  it('does not tip the planet over', () => {
    expect(getTurnTo([0, 1, 0], { yaw: 0, pitch: 0 }).pitch).toBe(MAX_PITCH)
  })
})
