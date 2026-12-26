import BigNumber from 'bignumber.js'
import lpAprs from 'config/constants/lpAprs.json'
import { getPoolApr, getFarmApr } from 'utils/apr'
import { BIG_TEN, BIG_ZERO } from 'utils/bigNumber'

// Blocks in a year at 0.45 seconds per block.
const blocksPerYear = 70080000

// The values of this file change every time the APRs are updated.
const [lpAddress, lpApr] = Object.entries(lpAprs)[0]

describe('getPoolApr', () => {
  it(`returns null when parameters are missing`, () => {
    const apr = getPoolApr(null, null, null, null, blocksPerYear)
    expect(apr).toBeNull()
  })
  it(`returns null when APR is infinite`, () => {
    const apr = getPoolApr(0, 0, 0, 0, blocksPerYear)
    expect(apr).toBeNull()
  })
  it(`get the correct pool APR`, () => {
    const apr = getPoolApr(10, 1, 100000, 1, blocksPerYear)
    expect(apr).toEqual(7008)
  })
})

describe('getFarmApr', () => {
  it(`returns null when parameters are missing`, () => {
    const { plantRewardsApr, lpRewardsApr } = getFarmApr(null, null, null, null, blocksPerYear)
    expect(plantRewardsApr).toBeNull()
    expect(lpRewardsApr).toEqual(0)
  })
  it(`returns null when APR is infinite`, () => {
    const { plantRewardsApr, lpRewardsApr } = getFarmApr(BIG_ZERO, BIG_ZERO, BIG_ZERO, '', blocksPerYear)
    expect(plantRewardsApr).toBeNull()
    expect(lpRewardsApr).toEqual(0)
  })
  it(`get the correct pool APR`, () => {
    const { plantRewardsApr, lpRewardsApr } = getFarmApr(
      BIG_TEN,
      new BigNumber(1),
      new BigNumber(100000),
      '',
      blocksPerYear,
    )
    expect(plantRewardsApr).toEqual(14016)
    expect(lpRewardsApr).toEqual(0)
  })
  it(`get the correct pool APR combined with LP APR`, () => {
    const { plantRewardsApr, lpRewardsApr } = getFarmApr(
      BIG_TEN,
      new BigNumber(1),
      new BigNumber(100000),
      lpAddress,
      blocksPerYear,
    )
    expect(plantRewardsApr).toEqual(14016)
    expect(lpRewardsApr).toEqual(lpApr)
  })
})
