import { BURST_SECONDS, createBurst, getCoinCount, hasLanded, isBurstOver, stepBurst } from 'components/Effects3D/burst'

const STEP = 1 / 120
const RADIUS = 16
const target = { x: 600, y: 420 }

const run = (viewport: { width: number; height: number }, origin: { x: number; y: number }) => {
  const burst = createBurst(origin, viewport, 40, RADIUS)
  let lowest = Infinity
  let widest = 0
  let highest = -Infinity
  while (!isBurstOver(burst)) {
    stepBurst(burst, STEP, target)
    burst.coins.forEach((coin) => {
      lowest = Math.min(lowest, coin.y)
      if (!coin.takeOff) {
        widest = Math.max(widest, Math.abs(coin.x))
        highest = Math.max(highest, coin.y)
      }
    })
  }
  return { burst, lowest, widest, highest }
}

describe('getCoinCount', () => {
  it('goes from 12 to 40 with the log of the amount', () => {
    expect(getCoinCount(0)).toBe(12)
    expect(getCoinCount(1)).toBeGreaterThan(12)
    expect(getCoinCount(30)).toBeGreaterThan(getCoinCount(3))
    expect(getCoinCount(1000)).toBe(40)
    expect(getCoinCount(1e9)).toBe(40)
  })

  it('is the minimum when the amount is not known', () => {
    expect(getCoinCount(NaN)).toBe(12)
    expect(getCoinCount(undefined)).toBe(12)
  })
})

describe('the coin burst', () => {
  const desktop = { width: 1440, height: 900 }
  const phone = { width: 390, height: 844 }
  const cases: [string, { width: number; height: number }, { x: number; y: number }][] = [
    ['from the middle of a desktop page', desktop, { x: 100, y: 0 }],
    ['from the top', desktop, { x: -500, y: 400 }],
    ['from the bottom edge', desktop, { x: 0, y: -440 }],
    ['from a button scrolled out of view', desktop, { x: 0, y: 2000 }],
    ['on a phone', phone, { x: 120, y: -100 }],
  ]

  cases.forEach(([name, viewport, origin]) => {
    it(`${name}: every coin bounces, stays in view and ends at the wallet`, () => {
      const { burst, lowest, widest } = run(viewport, origin)
      expect(burst.coins.every(({ bounces }) => bounces >= 1)).toBe(true)
      expect(lowest).toBeGreaterThanOrEqual(-viewport.height / 2 + RADIUS)
      expect(widest).toBeLessThanOrEqual(viewport.width / 2)
      burst.coins.forEach((coin) => {
        expect(coin.x).toBeCloseTo(target.x)
        expect(coin.y).toBeCloseTo(target.y)
        expect(coin.scale).toBe(0)
      })
    })
  })

  it('takes less than two seconds and lands its first coin before the end', () => {
    expect(BURST_SECONDS).toBeLessThan(2)
    const burst = createBurst({ x: 0, y: 0 }, desktop, 20, RADIUS)
    let landedAt = 0
    while (!isBurstOver(burst)) {
      stepBurst(burst, STEP, target)
      if (!landedAt && hasLanded(burst)) landedAt = burst.time
    }
    expect(landedAt).toBeGreaterThan(1)
    expect(landedAt).toBeLessThan(BURST_SECONDS + STEP)
  })
})
