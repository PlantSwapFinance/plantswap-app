import BigNumber from 'bignumber.js'
import { VerticalGarden } from 'state/types'
import {
  earnsPlant,
  getMissingApproval,
  getTitles,
  getTokenPrices,
  getVerticalGardenAprs,
  getWithdrawable,
} from 'views/VerticalGardens/helpers'

const token = (symbol: string) => ({ symbol, decimals: 18 })

const garden = (overrides: Partial<VerticalGarden> = {}): VerticalGarden =>
  ({
    vgId: 1,
    stakingToken: token('CAKE'),
    stakingRewardToken: token('CAKE'),
    verticalEarningToken: token('PLANT'),
    // 1,000 blocks between the two updates, 1,000 tokens staked.
    lastRewardUpdateBlock: new BigNumber(2000),
    lastRewardUpdateBlockPrevious: new BigNumber(1000),
    // Those blocks took 3 seconds each.
    lastRewardUpdateSeconds: 3000,
    lastRewardUpdateTotalStakedToken: new BigNumber(1000),
    lastRewardUpdateRewardTokenGained: new BigNumber(0.01),
    // Allocated now, with a stake that halved since the last update.
    plantPerBlock: new BigNumber(0.00001),
    totalStaked: new BigNumber(500),
    stakingTokenPrice: 16,
    ...overrides,
  }) as VerticalGarden

const plantPrice = new BigNumber(0.5)
const cakePrice = new BigNumber(2)
// Blocks in a year at 0.45 seconds per block.
const blocksPerYear = 70080000

describe('getVerticalGardenAprs', () => {
  it('annualises the reward over the time it took, not over the block count', () => {
    const { rewardTokenApr } = getVerticalGardenAprs(garden(), plantPrice, cakePrice, blocksPerYear)

    // 0.01 / 3000 seconds * 31,536,000 seconds / 1000 staked * 100
    expect(rewardTokenApr.toNumber()).toBeCloseTo(10.512)
  })

  it('computes the PLANT APR from the current allocation, stake and CAKE price', () => {
    const { plantTokenApr } = getVerticalGardenAprs(garden(), plantPrice, cakePrice, blocksPerYear)

    // 0.00001 * 70,080,000 / 500 = 1.4016 PLANT per CAKE per year, at 0.5 / 2 CAKE per PLANT
    expect(plantTokenApr.toNumber()).toBeCloseTo(35.04)
  })

  it('uses the configured price for staking tokens other than CAKE', () => {
    const { plantTokenApr } = getVerticalGardenAprs(
      garden({ stakingToken: token('BREW'), stakingRewardToken: token('BREW'), stakingTokenPrice: 1 } as never),
      plantPrice,
      cakePrice,
      blocksPerYear,
    )

    expect(plantTokenApr.toNumber()).toBeCloseTo(70.08)
  })

  it('leaves the reward APR at zero while the time between updates is unknown', () => {
    const { rewardTokenApr, plantTokenApr } = getVerticalGardenAprs(
      garden({ lastRewardUpdateSeconds: undefined }),
      plantPrice,
      cakePrice,
      blocksPerYear,
    )

    expect(rewardTokenApr.toNumber()).toBe(0)
    expect(plantTokenApr.toNumber()).toBeGreaterThan(0)
  })

  it('ignores the PLANT gained at the last update', () => {
    const { plantTokenApr } = getVerticalGardenAprs(
      garden({
        lastRewardUpdatePlantGained: new BigNumber(1000),
        lastRewardUpdateBlockPrevious: new BigNumber(2000),
      }),
      plantPrice,
      cakePrice,
      blocksPerYear,
    )

    expect(plantTokenApr.toNumber()).toBeCloseTo(35.04)
  })

  it('returns a zero PLANT APR without an allocation, a stake or a price', () => {
    const aprs = [
      getVerticalGardenAprs(garden({ plantPerBlock: undefined }), plantPrice, cakePrice, blocksPerYear),
      getVerticalGardenAprs(garden({ totalStaked: new BigNumber(0) }), plantPrice, cakePrice, blocksPerYear),
      getVerticalGardenAprs(garden(), new BigNumber(0), new BigNumber(0), blocksPerYear),
    ]

    aprs.forEach(({ plantTokenApr }) => expect(plantTokenApr.toNumber()).toBe(0))
  })

  it('returns a zero reward APR until the garden has been updated twice with a stake', () => {
    const noBlocks = getVerticalGardenAprs(
      garden({ lastRewardUpdateBlockPrevious: new BigNumber(2000) }),
      plantPrice,
      cakePrice,
      blocksPerYear,
    )
    const noStake = getVerticalGardenAprs(
      garden({ lastRewardUpdateTotalStakedToken: new BigNumber(0) }),
      plantPrice,
      cakePrice,
      blocksPerYear,
    )

    ;[noBlocks, noStake].forEach(({ rewardTokenApr }) => expect(rewardTokenApr.toNumber()).toBe(0))
  })
})

describe('getTokenPrices', () => {
  it('uses the live price for CAKE over the configured one', () => {
    expect(getTokenPrices(garden({ stakingTokenPrice: 16 }), cakePrice)).toEqual({
      stakingTokenPrice: 2,
      rewardTokenPrice: 2,
    })
  })

  it('uses the configured price for other tokens, or zero without one', () => {
    const brew = garden({
      stakingToken: token('BREW'),
      stakingRewardToken: token('BREW'),
      stakingTokenPrice: 3,
    } as never)
    expect(getTokenPrices(brew, cakePrice)).toEqual({ stakingTokenPrice: 3, rewardTokenPrice: 0 })
  })
})

describe('getTitles', () => {
  const t = (key: string, data?: { symbol?: string }) => key.replace('%symbol%', data?.symbol ?? '')

  it('names PLANT only when the garden has an allocation for it', () => {
    const withPlant = garden({ verticalGardenMasterGardenerAllocPt: 10 })
    expect(earnsPlant(withPlant)).toBe(true)
    expect(getTitles(withPlant, t)).toEqual({ title: 'Earn 🌱PLANT + CAKE', subtitle: 'Stake CAKE' })

    expect(earnsPlant(garden())).toBe(false)
    expect(getTitles(garden(), t).title).toBe('Earn CAKE')
  })
})

describe('getWithdrawable', () => {
  const staked = (overrides: Partial<VerticalGarden>) =>
    garden({ userData: { stakedBalance: new BigNumber(3) } as VerticalGarden['userData'], ...overrides })

  it('is the whole stake in a garden that withdraws normally', () => {
    expect(getWithdrawable(staked({ pooledStake: new BigNumber(1) })).toNumber()).toBe(3)
  })

  it('stops at what the pool holds when only the emergency withdrawal works', () => {
    const withPool = (pooledStake?: BigNumber) =>
      getWithdrawable(staked({ emergencyWithdrawOnly: true, pooledStake }))?.toNumber()
    expect(withPool(new BigNumber(1))).toBe(1)
    expect(withPool(new BigNumber(10))).toBe(3)
  })

  it('is unknown, rather than the whole stake, until the pool has been read', () => {
    expect(getWithdrawable(staked({ emergencyWithdrawOnly: true, pooledStake: undefined }))).toBeUndefined()
  })

  it('is zero without a wallet', () => {
    expect(getWithdrawable(garden({ emergencyWithdrawOnly: true, pooledStake: new BigNumber(1) })).toNumber()).toBe(0)
  })
})

describe('getMissingApproval', () => {
  const approved = (userData: Record<string, string>, overrides: Partial<VerticalGarden> = {}) =>
    getMissingApproval(garden({ userData: { stakedBalance: '3', ...userData } as never, ...overrides }))
  const emergency = { emergencyWithdrawOnly: true, verticalGardenMasterGardenerAllocPt: 10 }
  const paysPlant = { verticalGardenMasterGardenerAllocPt: 10 }

  it('asks for the staking token again when the allowance is below the stake', () => {
    expect(approved({ allowance: '0' })).toBe('staking')
    expect(approved({ allowance: '2' })).toBe('staking')
    expect(approved({ allowance: '3' })).toBeUndefined()
  })

  it('needs no more than the pool can pay back in an emergency withdrawal', () => {
    expect(approved({ allowance: '1' }, { ...emergency, pooledStake: new BigNumber(1) })).toBeUndefined()
    expect(approved({ allowance: '1' }, { ...emergency, pooledStake: new BigNumber(2) })).toBe('staking')
  })

  it('covers the reward that a normal withdrawal harvests', () => {
    expect(approved({ allowance: '3', estimateReward: '4' })).toBe('staking')
    expect(approved({ allowance: '4', estimateReward: '4' })).toBeUndefined()
  })

  it('asks for PLANT where a normal withdrawal pays it', () => {
    const plant = (allowancePlant: string, overrides = paysPlant) =>
      approved({ allowance: '3', allowancePlant, estimatePlantReward: '5' }, overrides)
    expect(plant('0')).toBe('plant')
    expect(plant('4')).toBe('plant')
    expect(plant('5')).toBeUndefined()
    expect(plant('0', { ...emergency, pooledStake: new BigNumber(9) } as never)).toBeUndefined()
    expect(plant('0', { verticalGardenMasterGardenerAllocPt: 0 })).toBeUndefined()
  })

  it('leaves PLANT out while nothing is staked', () => {
    expect(approved({ stakedBalance: '0', allowance: '1', allowancePlant: '0' }, paysPlant)).toBeUndefined()
  })
})
