import BigNumber from 'bignumber.js'
import { VerticalGarden } from 'state/types'
import { getVerticalGardenAprs } from 'views/VerticalGardens/helpers'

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
    lastRewardUpdateTotalStakedToken: new BigNumber(1000),
    lastRewardUpdateRewardTokenGained: new BigNumber(0.01),
    lastRewardUpdatePlantGained: new BigNumber(0.02),
    stakingTokenPrice: 16,
    ...overrides,
  }) as VerticalGarden

const plantPrice = new BigNumber(0.5)
const cakePrice = new BigNumber(2)

describe('getVerticalGardenAprs', () => {
  it('annualises the reward gained per staked token', () => {
    const { rewardTokenApr } = getVerticalGardenAprs(garden(), plantPrice, cakePrice)

    // 0.01 / 1000 blocks * 10,512,000 blocks / 1000 staked * 100
    expect(rewardTokenApr.toNumber()).toBeCloseTo(10.512)
  })

  it('converts the PLANT gained to the price of the staked CAKE', () => {
    const { plantTokenApr } = getVerticalGardenAprs(garden(), plantPrice, cakePrice)

    // 0.02 / 1000 * 10,512,000 / 1000 = 0.21024 PLANT per CAKE per year, at 0.5 / 2 CAKE per PLANT
    expect(plantTokenApr.toNumber()).toBeCloseTo(5.256)
  })

  it('uses the configured price for staking tokens other than CAKE', () => {
    const { plantTokenApr } = getVerticalGardenAprs(
      garden({ stakingToken: token('BREW'), stakingRewardToken: token('BREW'), stakingTokenPrice: 1 } as never),
      plantPrice,
      cakePrice,
    )

    expect(plantTokenApr.toNumber()).toBeCloseTo(10.512)
  })

  it('returns zero until the garden has been updated twice or has a stake', () => {
    const noBlocks = getVerticalGardenAprs(
      garden({ lastRewardUpdateBlockPrevious: new BigNumber(2000) }),
      plantPrice,
      cakePrice,
    )
    const noStake = getVerticalGardenAprs(
      garden({ lastRewardUpdateTotalStakedToken: new BigNumber(0) }),
      plantPrice,
      cakePrice,
    )

    ;[noBlocks, noStake].forEach(({ rewardTokenApr, plantTokenApr }) => {
      expect(rewardTokenApr.toNumber()).toBe(0)
      expect(plantTokenApr.toNumber()).toBe(0)
    })
  })
})
