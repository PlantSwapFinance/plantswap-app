import { ChainId, CurrencyAmount, Pair, Route, Token, Trade, TradeType } from '@pancakeswap/sdk'
import { computeTradePriceBreakdown, warningSeverity } from 'utils/prices'
import {
  COIN_RADIUS,
  POND_RADIUS,
  REACTIONS,
  Severity,
  getCoinRadius,
  getPondRadius,
  getReserveShare,
  hasLiquidity,
} from 'components/Pond/pondModel'
import {
  FALL_SECONDS,
  PondTarget,
  SETTLE_SECONDS,
  createPondClock,
  getDropPosition,
  getWaveHeight,
} from 'components/Pond/pondMotion'
import { getRoom } from 'components/Pond/useRoomBeside'
import { getMostMovedHop } from 'views/Swap/pond/pondModel'

const token = (id: number) => new Token(ChainId.BSC, `0x${String(id).padStart(40, '0')}`, 18, `T${id}`)
const [A, B, C, D] = [1, 2, 3, 4].map(token)
const amount = (of: Token, raw: bigint) => CurrencyAmount.fromRawAmount(of, raw)
const pool = (a: Token, reserveA: bigint, b: Token, reserveB: bigint) =>
  new Pair(amount(a, reserveA), amount(b, reserveB))
const M = 1_000_000n

const deep = pool(A, 1_000n * M, B, 2_000n * M)
const shallow = pool(B, 20n * M, C, 30n * M)
const last = pool(C, 900n * M, D, 900n * M)

describe('the pool the pond shows', () => {
  it('is the only pool of a direct trade', () => {
    const trade = new Trade(new Route([deep], A, B), amount(A, M), TradeType.EXACT_INPUT)
    const hop = getMostMovedHop(trade)
    expect(hop.pair).toBe(deep)
    expect(hop.input.quotient).toBe(trade.inputAmount.quotient)
    expect(hop.output.quotient).toBe(trade.outputAmount.quotient)
  })

  it('is the pool with the highest price impact of a longer route', () => {
    const trade = new Trade(new Route([deep, shallow, last], A, D), amount(A, M), TradeType.EXACT_INPUT)
    const hop = getMostMovedHop(trade)
    expect(hop.pair).toBe(shallow)
    expect(hop.index).toBe(1)
    expect(hop.input.currency.equals(B)).toBe(true)
    expect(hop.output.currency.equals(C)).toBe(true)

    // Check the shortcut against the page's own formula, one pool at a time.
    const alone = [
      new Trade(new Route([deep], A, B), amount(A, M), TradeType.EXACT_INPUT),
      new Trade(new Route([shallow], B, C), hop.input, TradeType.EXACT_INPUT),
      new Trade(new Route([last], C, D), hop.output, TradeType.EXACT_INPUT),
    ].map((single) => Number(computeTradePriceBreakdown(single).priceImpactWithoutFee!.toFixed(6)))
    expect(Math.max(...alone)).toBe(alone[1])
  })

  it('follows a trade with an exact output', () => {
    const trade = new Trade(new Route([deep, shallow], A, C), amount(C, M), TradeType.EXACT_OUTPUT)
    expect(getMostMovedHop(trade).pair).toBe(shallow)
  })

  it('needs both reserves', () => {
    expect(hasLiquidity(deep)).toBe(true)
    expect(hasLiquidity(pool(A, 0n, B, 0n))).toBe(false)
    expect(hasLiquidity(null)).toBe(false)
  })

  it('measures amounts against the right reserve', () => {
    expect(getReserveShare(deep, amount(B, 500n * M))).toBeCloseTo(0.25)
    expect(getReserveShare(pool(A, 0n, B, 0n), amount(B, M))).toBe(0)
  })
})

describe('sizes', () => {
  it('gives a bigger pool a wider pond, within limits', () => {
    const radii = [0, 100, 5_000, 80_000, 3_000_000, 1e9].map(getPondRadius)
    expect(radii).toEqual([...radii].sort((a, b) => a - b))
    expect(radii[0]).toBe(POND_RADIUS.min)
    expect(radii[5]).toBeCloseTo(POND_RADIUS.max)
    expect(getPondRadius(undefined)).toBeCloseTo((POND_RADIUS.min + POND_RADIUS.max) / 2)
  })

  it('grows the coin with the amount, within limits', () => {
    const radii = [0, 1e-5, 1e-3, 0.05, 5].map(getCoinRadius)
    expect(radii).toEqual([...radii].sort((a, b) => a - b))
    expect(new Set(radii).size).toBe(radii.length)
    expect(radii[0]).toBe(COIN_RADIUS.min)
    expect(radii[4]).toBeCloseTo(COIN_RADIUS.max)
  })

  it('shows the pond only where it fits beside the form', () => {
    expect(getRoom(800, 700)).toBeNull()
    expect(getRoom(1280, 993)).toBe(247)
    expect(getRoom(2500, 1400)).toBe(380)
  })
})

describe('the reaction of the water', () => {
  const steps = [0, 1, 2, 3, 4] as Severity[]

  it('gets stronger with every warning level of the page', () => {
    steps.slice(1).forEach((severity) => {
      const [before, after] = [REACTIONS[(severity - 1) as Severity], REACTIONS[severity]]
      expect(after.wave).toBeGreaterThan(before.wave)
      expect(after.drops).toBeGreaterThan(before.drops)
      expect(after.level).toBeLessThan(before.level)
    })
    expect(REACTIONS[0].drops).toBe(0)
    expect(REACTIONS[0].level).toBe(1)
    expect(REACTIONS[4].level).toBeGreaterThan(0)
  })

  it('uses the levels of the page', () => {
    const severityOf = (raw: bigint) =>
      warningSeverity(
        computeTradePriceBreakdown(new Trade(new Route([deep], A, B), amount(A, raw), TradeType.EXACT_INPUT))
          .priceImpactWithoutFee,
      )
    expect([M, 20n * M, 40n * M, 80n * M, 500n * M].map(severityOf)).toEqual(steps)
  })
})

describe('the motion of the pond', () => {
  const target = (changes: Partial<PondTarget> = {}): PondTarget => ({
    radius: 1.2,
    coinRadius: 0.3,
    dropKey: 'one',
    reaction: REACTIONS[3],
    restLevel: 1,
    ...changes,
  })
  const FRAME = 1 / 60
  const still = target({ dropKey: null, coinRadius: 0 })
  const run = (clock: ReturnType<typeof createPondClock>, wanted: PondTarget, seconds: number) => {
    let moving = true
    for (let time = 0; time < seconds; time += FRAME) moving = clock.step(wanted, FRAME)
    return moving
  }

  it('rests while there is no trade', () => {
    expect(createPondClock(still).step(still, FRAME)).toBe(false)
  })

  it('drops the coin once typing stops, then lowers the water and rests', () => {
    const clock = createPondClock(still)
    ;['1', '12', '123'].forEach((dropKey) => run(clock, target({ dropKey }), SETTLE_SECONDS / 2))
    expect(clock.motion.dropTime).toBeNull()
    expect(clock.motion.waves).toHaveLength(0)
    expect(clock.motion.level).toBe(1)

    const wanted = target({ dropKey: '123' })
    run(clock, wanted, SETTLE_SECONDS / 2 + FALL_SECONDS + 0.1)
    expect(clock.motion.waves).toHaveLength(1)
    expect(clock.motion.splash?.drops).toBe(REACTIONS[3].drops)

    expect(run(clock, wanted, 6)).toBe(false)
    expect(clock.motion.level).toBe(REACTIONS[3].level)
    expect(clock.motion.coinHeight).toBe(1)
    expect(clock.motion.coinRadius).toBe(0.3)
  })

  it('does not drop again when only the reserves change', () => {
    const clock = createPondClock(still)
    run(clock, target(), 6)
    run(clock, target({ radius: 1.25 }), 1)
    expect(clock.motion.dropTime).toBeNull()
    expect(clock.motion.waves).toHaveLength(0)
  })

  it('drops once more for an amount typed during a drop', () => {
    const clock = createPondClock(still)
    run(clock, target(), SETTLE_SECONDS + 0.1)
    run(clock, target({ dropKey: 'two', reaction: REACTIONS[0] }), 8)
    expect(clock.motion.level).toBe(REACTIONS[0].level)
  })

  it('fills up again when the amount is cleared, and dries out without a pool', () => {
    const clock = createPondClock(still)
    run(clock, target(), 6)
    expect(run(clock, still, 6)).toBe(false)
    expect(clock.motion.level).toBe(1)
    expect(clock.motion.coinRadius).toBe(0)
    run(clock, { ...still, restLevel: 0 }, 6)
    expect(clock.motion.level).toBe(0)
  })

  it('shows the outcome at once with reduced motion', () => {
    const clock = createPondClock(still)
    clock.settle(target())
    expect(clock.motion.level).toBe(REACTIONS[3].level)
    expect(clock.motion.coinRadius).toBe(0.3)
    expect(clock.motion.splash).toBeNull()
  })

  it('moves waves outwards while they fade', () => {
    const height = (age: number, distance: number) => Math.abs(getWaveHeight([{ age, height: 0.2 }], distance))
    expect(height(0, 0)).toBeCloseTo(0.2)
    expect(height(1, 0)).toBeLessThan(0.001)
    expect(height(1, 1.15)).toBeGreaterThan(0.03)
    expect(height(1, 1.15)).toBeLessThan(0.2)
    expect(getWaveHeight([], 0)).toBe(0)
  })

  it('throws drops up and lets every one fall back', () => {
    for (let i = 0; i < REACTIONS[4].drops; i++) {
      expect(getDropPosition(i, { age: 0.15, speed: REACTIONS[4].splash }, 0.3)[1]).toBeGreaterThan(0)
      expect(getDropPosition(i, { age: 1.6, speed: REACTIONS[4].splash }, 0.3)[1]).toBeLessThan(0)
    }
  })
})
