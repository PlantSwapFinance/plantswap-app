import { LILY_COUNT, getOpenLilies } from 'components/Pond/lilies'
import { getRemainingShare, getSluiceTarget } from 'views/RemoveLiquidity/sluice/sluiceModel'
import { createSluiceClock } from 'views/RemoveLiquidity/sluice/sluiceMotion'

describe('taking liquidity out', () => {
  it('leaves the share the pool itself would work out', () => {
    // 30 of 200 LP tokens, and 10 of them go: 20 of 190 stay.
    expect(getRemainingShare(30 / 200, 10 / 30)).toBeCloseTo(20 / 190)
    expect(getRemainingShare(0.15, 0)).toBe(0.15)
    expect(getRemainingShare(0.15, 1)).toBe(0)
  })

  it('keeps all of the pool for its only provider, until everything is out', () => {
    expect(getRemainingShare(1, 0.5)).toBe(1)
    expect(getRemainingShare(1, 1)).toBe(0)
  })

  it('fills the buckets with what leaves the pond', () => {
    const targets = [0, 0.25, 0.5, 1].map((part) => getSluiceTarget(1.4, 0.1, part))
    expect(targets.map(({ buckets }) => buckets)).toEqual([0, 0.25, 0.5, 1])
    targets.forEach(({ level, buckets }) => expect(level / 0.9 + buckets).toBeCloseTo(1))
    expect(targets[0].opening).toBe(0)
    expect(targets[1].opening).toBeGreaterThan(0.2)
    expect(targets[3]).toMatchObject({ opening: 1, level: 0, openLilies: 0 })
    expect(targets[0].openLilies).toBe(getOpenLilies(0.1))
    expect(targets[0].openLilies).toBeLessThan(LILY_COUNT)
  })
})

describe('the sluice', () => {
  const [shut, half] = [0, 0.5].map((part) => getSluiceTarget(1.4, 0.1, part))
  const run = (clock: ReturnType<typeof createSluiceClock>, target: typeof shut, seconds: number) => {
    let moving = true
    for (let time = 0; time < seconds; time += 1 / 60) moving = clock.step(target, 1 / 60)
    return moving
  }

  it('rests until it opens, and again once the water has run', () => {
    const clock = createSluiceClock(shut)
    expect(clock.step(shut, 1 / 60)).toBe(false)
    expect(run(clock, half, 1)).toBe(true)
    expect(run(clock, half, 8)).toBe(false)
    expect(clock.motion).toMatchObject(half)
    expect(clock.motion.flow).toBeGreaterThan(2)
  })

  it('takes the water back when the slider goes back', () => {
    const clock = createSluiceClock(half)
    run(clock, shut, 8)
    expect(clock.motion).toMatchObject(shut)
  })

  it('has a still frame', () => {
    const clock = createSluiceClock(shut)
    clock.settle(half)
    expect(clock.motion).toMatchObject({ ...half, flow: 0 })
  })
})
