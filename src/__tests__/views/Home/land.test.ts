import BigNumber from 'bignumber.js'
import farmsConfig from 'config/constants/farms'
import verticalGardensConfig from 'config/constants/verticalGardens'
import { Farm, VerticalGarden } from 'state/types'
import { CROP_RADIUS, LAND, LAND_SPOTS } from 'views/Home/land/landLayout'
import {
  DEMO_SCENE,
  LandPosition,
  getCropSize,
  getFarmPositions,
  getGrowth,
  getRipeness,
  getTotalUsd,
  getVerticalGardenPositions,
  toLandScene,
} from 'views/Home/land/landModel'

const wei = (amount: string) => new BigNumber(amount).times('1e18').toFixed(0)

const farm = (pid: number, stakedBalance: string, earnings: string, rest: Partial<Farm> = {}): Farm => ({
  ...farmsConfig.find((config) => config.pid === pid),
  userData: { allowance: '0', tokenBalance: '0', stakedBalance: wei(stakedBalance), earnings: wei(earnings) },
  ...rest,
})

const garden = (vgId: number, userData: Record<string, string>, rest: Partial<VerticalGarden> = {}) =>
  ({
    ...verticalGardensConfig.find((config) => config.vgId === vgId),
    userData: Object.fromEntries(Object.entries(userData).map(([key, amount]) => [key, wei(amount)])),
    ...rest,
  }) as unknown as VerticalGarden

const CAKE_PRICE = new BigNumber(2)

const withUsd = (...values: (number | undefined)[]) => values.map((stakeUsd) => ({ stakeUsd }) as LandPosition)

describe('sizes on the land', () => {
  it('grows a crop with the log of the stake, and never hides one', () => {
    expect(getCropSize(undefined)).toBe(0.45)
    expect(getCropSize(0.01)).toBe(0.45)
    expect(getCropSize(100)).toBeCloseTo((0.45 + 1) / 2)
    expect(getCropSize(10000)).toBe(1)
    expect(getCropSize(5e6)).toBe(1)
  })

  it('is a seed without a stake, and at least a sprout with one', () => {
    expect(getGrowth([])).toBe(0)
    expect(getGrowth(withUsd(undefined))).toBe(0.35)
    expect(getGrowth(withUsd(10))).toBeLessThan(getGrowth(withUsd(10, 500)))
    expect(getGrowth(withUsd(1e6))).toBe(1)
  })

  it('ripens the fruit with the largest reward', () => {
    const rewards = (...amounts: number[]) => amounts.map((amount) => ({ amount, text: '', symbol: '' }))
    expect(getRipeness(rewards(0))).toBe(0)
    expect(getRipeness(rewards(1e-9))).toBeGreaterThan(0)
    expect(getRipeness(rewards(0.1))).toBeLessThan(getRipeness(rewards(0.1, 1)))
    expect(getRipeness(rewards(500))).toBe(1)
  })
})

describe('positions', () => {
  it('has one per staked farm or garden, with the amounts of their cards', () => {
    const positions = getFarmPositions(
      [farm(4, '12.34567', '3.21099'), farm(5, '0', '0'), farm(10, '0.00001234', '0', { multiplier: '0X' })],
      CAKE_PRICE,
    )
    expect(positions.map(({ kind, sourceId, href }) => [kind, sourceId, href])).toEqual([
      ['farm', 4, '/farms'],
      ['garden', 10, '/gardens/history'],
    ])
    expect(positions[0].stake).toMatchObject({ text: '12.345', symbol: 'LP' })
    expect(positions[0].rewards[0]).toMatchObject({ text: '3.210', symbol: 'PLANT' })
    expect(positions[0].canHarvest).toBe(true)
    expect(positions[1].stake).toMatchObject({ text: '0.00001234', symbol: 'CAKE' })
    expect(positions[1].canHarvest).toBe(false)
  })

  it('values a pair by its share of the pool, and a garden by its token', () => {
    const priced = (config: Farm, busdPrice: string): Farm => ({
      ...config,
      quoteToken: { ...config.quoteToken, busdPrice },
    })
    const pool = { lpTotalSupply: wei('100'), quoteTokenAmountTotal: '50' }
    const positions = getFarmPositions(
      // The price the farms store has for CAKE is not used.
      [
        priced(farm(4, '10', '0', pool), '400'),
        priced(farm(7, '4', '0'), '1'),
        priced(farm(12, '10', '0', pool), '99999'),
      ],
      CAKE_PRICE,
    )
    // 50 BNB at $400, twice, is $40000 for 100 LP.
    expect(positions.map(({ stakeUsd }) => stakeUsd)).toEqual([4000, 4, 20])
    expect(getTotalUsd(positions)).toBe(4024)
  })

  it('has no value, rather than a wrong one, before the prices arrive', () => {
    const positions = getFarmPositions(
      [farm(4, '10', '0'), farm(4, '10', '0', { lpTotalSupply: '0' }), farm(0, '1', '0')],
      CAKE_PRICE,
    )
    expect(positions.map(({ stakeUsd }) => stakeUsd)).toEqual([undefined, undefined, undefined])
  })

  it('shows both rewards of a vertical garden, with the amounts of its table', () => {
    const [position] = getVerticalGardenPositions(
      [
        garden(
          8,
          { stakedBalance: '1234.5', estimateReward: '0.123456', estimatePlantReward: '7' },
          { emergencyWithdrawOnly: false },
        ),
        garden(1, { stakedBalance: '0' }),
        garden(2, {}, { userData: undefined }),
      ],
      CAKE_PRICE,
    )
    expect(position.stake.text).toBe('1,234.50000')
    expect(position.stakeUsd).toBe(2469)
    expect(position.rewards.map(({ text, symbol }) => `${text} ${symbol}`)).toEqual(['0.12346 CAKE', '7.00000 PLANT'])
    expect(position.canHarvest).toBe(true)
  })

  it('leaves the harvest off when only the second reward is waiting, as the page does', () => {
    const [position] = getVerticalGardenPositions(
      [
        garden(
          8,
          { stakedBalance: '1', estimateReward: '0', estimatePlantReward: '7' },
          { emergencyWithdrawOnly: false },
        ),
      ],
      new BigNumber(0),
    )
    expect(position.canHarvest).toBe(false)
    expect(position.stakeUsd).toBeUndefined()
  })

  it('leaves the harvest off where the garden rejects it', () => {
    const [position] = getVerticalGardenPositions(
      [garden(8, { stakedBalance: '1', estimateReward: '2' }, { emergencyWithdrawOnly: true })],
      CAKE_PRICE,
    )
    expect(position.canHarvest).toBe(false)
  })
})

describe('the layout', () => {
  it('has a spot for every stake a wallet can have', () => {
    expect(LAND_SPOTS.length).toBeGreaterThanOrEqual(farmsConfig.length + verticalGardensConfig.length)
  })

  it('keeps crops on the land, off the plant and off each other', () => {
    LAND_SPOTS.forEach((spot, i) => {
      expect(spot.x - CROP_RADIUS).toBeGreaterThanOrEqual(LAND.minX)
      expect(spot.x + CROP_RADIUS).toBeLessThanOrEqual(LAND.maxX)
      expect(spot.z - CROP_RADIUS).toBeGreaterThanOrEqual(LAND.minZ)
      expect(spot.z + CROP_RADIUS).toBeLessThanOrEqual(LAND.maxZ)
      expect(Math.hypot(spot.x, spot.z)).toBeGreaterThan(0.8)
      LAND_SPOTS.slice(0, i).forEach((other) => {
        expect(Math.hypot(spot.x - other.x, spot.z - other.z)).toBeGreaterThanOrEqual(CROP_RADIUS * 2)
      })
    })
  })
})

describe('the scene', () => {
  it('draws one crop per position', () => {
    const positions = getFarmPositions([farm(4, '1', '0'), farm(10, '1', '2')], CAKE_PRICE)
    const scene = toLandScene('0xabc', positions)
    expect(scene.crops.map(({ id }) => id)).toEqual(positions.map(({ id }) => id))
    expect(scene.crops[0].ripeness).toBe(0)
    expect(scene.crops[1].ripeness).toBeGreaterThan(0)
  })

  it('matches the words of the example', () => {
    const count = (kind: string) => DEMO_SCENE.crops.filter((crop) => crop.kind === kind).length
    expect([count('farm'), count('garden'), count('verticalGarden')]).toEqual([2, 2, 1])
    expect(DEMO_SCENE.crops.filter(({ ripeness }) => ripeness > 0).length).toBeGreaterThan(2)
  })
})
