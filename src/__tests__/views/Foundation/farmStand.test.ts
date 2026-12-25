import {
  COIN_COUNT,
  CRATE_CAPACITY,
  PAN_CAPACITY,
  addSack,
  fillCrates,
  getSackSizes,
  getTilt,
  loadPan,
  orderCoins,
  shareCoins,
} from 'views/Foundation/Buy/stand/standModel'
import { StandTarget, createStandClock, getCoinPose, getCoinSeconds } from 'views/Foundation/Buy/stand/standMotion'
import { COUNTER_Y, getCoinPath, getJarX, getPanHook } from 'views/Foundation/Buy/stand/standLayout'
import { compareCosts } from 'views/Foundation/Buy/comparison'

const STOCK = 15_246.600594
const sizes = getSackSizes(STOCK)
const weigh = (counts: number[]) => counts.reduce((sum, count, i) => sum + count * sizes[i], 0)

describe('the crates', () => {
  it('uses round sacks that suit the stock', () => {
    expect(sizes).toEqual([1000, 200, 50])
    expect(getSackSizes(400)).toEqual([50, 10, 2.5])
    expect(getSackSizes(0)).toEqual([1000, 200, 50])
  })

  it.each([STOCK, 15_000, 9_999, 2_000, 1_050, 60, 12, 0])('holds a stock of %d to the smallest sack', (stock) => {
    const counts = fillCrates(stock, sizes)
    expect(stock - weigh(counts)).toBeGreaterThanOrEqual(0)
    expect(stock - weigh(counts)).toBeLessThan(sizes[2])
  })

  it('never overflows', () => {
    for (let stock = 1; stock < 1e9; stock *= 1.37) {
      fillCrates(stock, getSackSizes(stock)).forEach((count) => expect(count).toBeLessThanOrEqual(CRATE_CAPACITY))
      const counts = fillCrates(stock, getSackSizes(stock))
      const held = counts.reduce((sum, count, i) => sum + count * getSackSizes(stock)[i], 0)
      expect(held / stock).toBeGreaterThan(0.9)
    }
  })

  it('has every kind of sack while there is enough', () => {
    fillCrates(STOCK, sizes).forEach((count) => expect(count).toBeGreaterThan(0))
  })
})

describe('the pans', () => {
  it('holds the amount typed, biggest sacks first', () => {
    expect(loadPan(2_275, sizes)).toEqual([
      { kind: 0, fill: 1 },
      { kind: 0, fill: 1 },
      { kind: 1, fill: 1 },
      { kind: 2, fill: 1 },
      { kind: 2, fill: 0.5 },
    ])
    expect(loadPan(0, sizes)).toEqual([])
  })

  it('stops when a pan is full', () => {
    expect(loadPan(15_000, sizes)).toHaveLength(PAN_CAPACITY)
  })

  it('adds a sack to what is typed, up to the limit', () => {
    expect(addSack('', 1000, STOCK)).toEqual({ amount: '1000', capped: false })
    expect(addSack('0.1', 0.2, STOCK)).toEqual({ amount: '0.3', capped: false })
    expect(addSack('15000', 1000, STOCK)).toEqual({ amount: '15246.600594', capped: true })
    expect(addSack('', 1000, 0)).toEqual({ amount: '', capped: true })
  })
})

describe('the scale', () => {
  const tiltOf = (sale: bigint, market: bigint) => getTilt({ status: 'ready', result: compareCosts(sale, market) })

  it('leans to the cheaper one, further when it is much cheaper', () => {
    expect(tiltOf(950n, 1000n)).toBeGreaterThan(0)
    expect(tiltOf(1000n, 950n)).toBeLessThan(0)
    expect(tiltOf(500n, 1000n)).toBeGreaterThan(tiltOf(950n, 1000n))
    // The left pan, which is the sale's, goes down with a positive lean.
    expect(getPanHook(-1, 0.2)[1]).toBeLessThan(getPanHook(1, 0.2)[1])
  })

  it('is level when costs are about equal, and rests without a comparison', () => {
    expect(tiltOf(10_000n, 10_010n)).toBe(0)
    const result = compareCosts(500n, 1000n)
    for (const status of ['idle', 'closed', 'blocked', 'updating', 'unavailable'] as const) {
      expect(getTilt({ status, result })).toBe(0)
    }
  })

  const target = (changes: Partial<StandTarget> = {}): StandTarget => ({
    tilt: 0,
    hold: false,
    sacks: [],
    purchase: 0,
    coinSeconds: 4,
    ...changes,
  })
  const run = (clock: ReturnType<typeof createStandClock>, to: StandTarget, seconds = 12) => {
    let moving = true
    for (let i = 0; i < seconds * 60 && moving; i++) moving = clock.step(to, 1 / 60)
    return moving
  }

  it('comes to rest where it should lean', () => {
    const clock = createStandClock()
    expect(run(clock, target({ tilt: 0.2 }))).toBe(false)
    expect(clock.motion.tilt).toBe(0.2)
  })

  it('stays where it is while the quote is updated', () => {
    const clock = createStandClock()
    run(clock, target({ tilt: 0.2 }))
    run(clock, target({ tilt: 0, hold: true }))
    expect(clock.motion.tilt).toBe(0.2)
    run(clock, target({ tilt: -0.1 }))
    expect(clock.motion.tilt).toBe(-0.1)
  })

  it('only drops the sacks that are new', () => {
    const clock = createStandClock()
    const big = { kind: 0, fill: 1 }
    run(clock, target({ sacks: [big] }))
    const [settled] = clock.motion.sackAges
    clock.step(target({ sacks: [{ ...big }, { ...big }] }), 1 / 60)
    expect(clock.motion.sackAges[0]).toBe(settled)
    expect(clock.motion.sackAges[1]).toBeLessThan(settled)
  })

  it('shows the end at once under reduced motion', () => {
    const clock = createStandClock()
    clock.settle(target({ tilt: 0.2, purchase: 1 }))
    expect(clock.motion.tilt).toBe(0.2)
    expect(clock.motion.coinTime).toBe(4)
  })
})

describe('the jars', () => {
  it('shares the coins like the contract', () => {
    expect(shareCoins([4500, 4500, 1000])).toEqual([18, 18, 4])
    expect(shareCoins([3333, 3333, 3334]).reduce((a, b) => a + b, 0)).toBe(COIN_COUNT)
    expect(shareCoins([10_000])).toEqual([COIN_COUNT])
    expect(shareCoins([])).toEqual([])
    expect(shareCoins([9_990, 10])[1]).toBe(1)
  })

  it('ends with every coin in its own jar', () => {
    const counts = shareCoins([4500, 4500, 1000])
    const places = orderCoins(counts)
    expect(counts.map((_, jar) => places.filter((coin) => coin.jar === jar).length)).toEqual(counts)

    const paths = places.map((coin) => getCoinPath(coin, 3))
    const end = getCoinSeconds(paths)
    paths.forEach((path, i) => {
      expect(getCoinPose(i, end, path)).toMatchObject({ lie: 1 })
      const { x, y } = getCoinPose(i, end, path)!
      expect(Math.abs(x - getJarX(places[i].jar, 3))).toBeLessThan(0.1)
      expect(y).toBeGreaterThan(COUNTER_Y)
    })
    expect(getCoinPose(5, 0, paths[5])).toBeNull()
  })
})
