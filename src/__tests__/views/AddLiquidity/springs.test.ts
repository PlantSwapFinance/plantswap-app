import { ChainId, CurrencyAmount, Pair, Route, Token, Trade, TradeType } from '@pancakeswap/sdk'
import { LILY_COUNT, getLilyOpening, getOpenLilies } from 'components/Pond/lilies'
import { REACTIONS } from 'components/Pond/pondModel'
import { Ether } from 'constants/ether'
import { BUSD, PLANT, WBNB } from 'config/constants/tokens'
import { computeTradePriceBreakdown } from 'utils/prices'
import {
  PRICE_CHANGES,
  TODAY,
  formatLoss,
  getPriceChangeOutcome,
  getPriceRatio,
  isPricedFirst,
} from 'views/AddLiquidity/priceChange'
import {
  GATE_STEP,
  getGateScale,
  getLevel,
  getLevelAfterLoss,
  getMovedAmount,
  getOpening,
  getSampleReaction,
  getSampleTrade,
  getSplit,
  getTypedAmount,
} from 'views/AddLiquidity/springs/springsModel'
import { SpringsTarget, createSpringsClock } from 'views/AddLiquidity/springs/springsMotion'

const token = (id: number, decimals = 18) =>
  new Token(ChainId.BSC, `0x${String(id).padStart(40, '0')}`, decimals, `T${id}`)
const [A, B] = [token(1), token(2)]
const amount = (of: Token, whole: number) => CurrencyAmount.fromRawAmount(of, BigInt(whole) * 10n ** 18n)
const pool = (a: number, b: number) => new Pair(amount(A, a), amount(B, b))

describe('a price change', () => {
  it('has today in the middle and a doubling among its stops', () => {
    expect(TODAY).toBe((PRICE_CHANGES.length - 1) / 2)
    expect(PRICE_CHANGES).toContain(100)
    expect([...PRICE_CHANGES].sort((a, b) => a - b)).toEqual(PRICE_CHANGES)
  })

  it('leaves 5.7% less than holding when a price doubles', () => {
    const outcome = getPriceChangeOutcome(10, 1000, getPriceRatio(100))
    expect(formatLoss(outcome.loss)).toBe('5.7')
    expect(outcome.holdValue).toBe(3000)
    expect(outcome.poolValue).toBeCloseTo(2828.43, 1)
    expect(outcome.pricedAmount).toBeCloseTo(7.071, 3)
    expect(outcome.quoteAmount).toBeCloseTo(1414.21, 1)
  })

  it('keeps the two sides worth the same, and the product of the amounts', () => {
    PRICE_CHANGES.map(getPriceRatio).forEach((ratio) => {
      const outcome = getPriceChangeOutcome(4, 100, ratio)
      const price = (100 / 4) * ratio
      expect(outcome.pricedAmount * price).toBeCloseTo(outcome.quoteAmount, 8)
      expect(outcome.pricedAmount * price + outcome.quoteAmount).toBeCloseTo(outcome.poolValue, 8)
      expect(outcome.pricedAmount * outcome.quoteAmount).toBeCloseTo(400, 8)
      expect(outcome.poolValue).toBeLessThanOrEqual(outcome.holdValue + 1e-9)
    })
  })

  it('changes nothing at the price of today', () => {
    expect(getPriceChangeOutcome(4, 100, 1)).toEqual({
      loss: 0,
      holdValue: 200,
      poolValue: 200,
      pricedAmount: 4,
      quoteAmount: 100,
    })
  })

  it('names small losses', () => {
    expect(formatLoss(getPriceChangeOutcome(1, 1, getPriceRatio(5)).loss)).toBe('0.03')
    expect(formatLoss(getPriceChangeOutcome(1, 1, getPriceRatio(900)).loss)).toBe('42.5')
  })

  it('asks about the token that is priced in the other', () => {
    const plant = PLANT[ChainId.BSC]
    const busd = BUSD[ChainId.BSC]
    expect(isPricedFirst(plant, Ether)).toBe(true)
    expect(isPricedFirst(Ether, plant)).toBe(false)
    expect(isPricedFirst(WBNB, busd)).toBe(true)
    expect(isPricedFirst(busd, WBNB)).toBe(false)
    expect(isPricedFirst(A, B)).toBe(true)
  })
})

describe('gates', () => {
  it('stay shut without an amount and stop at the top', () => {
    const scale = getGateScale(1000)
    expect(getOpening(0, scale)).toBe(0)
    expect(getOpening(NaN, scale)).toBe(0)
    expect(getOpening(1e-12, scale)).toBeCloseTo(0.05)
    expect(getOpening(1000, scale)).toBe(1)
    expect(getOpening(1e9, scale)).toBe(1)
    expect(getTypedAmount(0, scale, 18)).toBe('')
  })

  it('rise together in the ratio of the pool', () => {
    ;[0.01, 1, 40, 700].forEach((first) => {
      const second = first * 250
      expect(getOpening(first, getGateScale(1000))).toBeCloseTo(getOpening(second, getGateScale(250000)), 10)
    })
  })

  it('come back to the step they were left at', () => {
    ;[getGateScale(3.21), getGateScale(48_000_000), getGateScale(undefined)].forEach((scale) => {
      for (let step = 10; step <= 1 / GATE_STEP; step++) {
        const opening = step * GATE_STEP
        const back = getOpening(Number(getTypedAmount(opening, scale, 18)), scale)
        expect(Math.round(back / GATE_STEP)).toBe(step)
      }
    })
  })

  it('open and shut one step at a time', () => {
    const scale = getGateScale(1000)
    const smallest = getMovedAmount(GATE_STEP, 0, scale, 18)
    expect(smallest).toBe('0.001')
    const crack = getOpening(Number(smallest), scale)
    expect(Number(getMovedAmount(crack + GATE_STEP, crack, scale, 18))).toBeGreaterThan(0.001)
    expect(getMovedAmount(crack - GATE_STEP, crack, scale, 18)).toBe('')
  })

  it('write amounts a form can read', () => {
    const scale = { min: 1e-9, max: 1e9 }
    for (let opening = 0.05; opening <= 1; opening += 0.05) {
      expect(getTypedAmount(opening, scale, 18)).toMatch(/^\d+(\.\d*[1-9])?$/)
    }
    // Less than the token can be divided into.
    expect(getTypedAmount(0.05, scale, 6)).toBe('')
    expect(getTypedAmount(1, { min: 1, max: 1_234_567 }, 18)).toBe('1230000')
  })
})

describe('the pond of a deposit', () => {
  it('opens its lilies one after the other', () => {
    expect(getOpenLilies(0)).toBe(0)
    expect(getOpenLilies(0.0001)).toBe(0)
    expect(getOpenLilies(0.01)).toBeCloseTo(LILY_COUNT / 2)
    expect(getOpenLilies(1)).toBe(LILY_COUNT)
    expect([0, 1, 2, 3].map((index) => getLilyOpening(2.5, index))).toEqual([1, 1, 0.5, 0])
  })

  it('rises with the share, and starts empty when the pool is new', () => {
    const levels = [0, 0.001, 0.1, 1].map((share) => getLevel(false, share, [0, 0]))
    expect([...levels].sort()).toEqual(levels)
    expect(levels[3]).toBe(1)
    expect(getLevel(true, 0, [0, 0])).toBe(0)
    expect(getLevel(true, 1, [1, 1])).toBeCloseTo(1)
  })

  it('is half one token and half the other, until a price changes', () => {
    expect(getSplit(1, [0.4, 0.4], false)).toBe(0.5)
    expect(getSplit(2, [0.4, 0.4], false)).toBeCloseTo(1 / 3)
    expect(getSplit(2, [0.4, 0.4], false) + getSplit(1 / 2, [0.4, 0.4], false)).toBeCloseTo(1)
    expect(getSplit(1, [0.4, 0], true)).toBe(1)
    expect(getSplit(1, [0, 0.4], true)).toBe(0)
  })

  it('sinks below the mark for any loss, and never runs dry', () => {
    const levels = [0, -0.001, -0.057, -0.425].map((loss) => getLevelAfterLoss(0.8, loss))
    expect(levels[0]).toBe(0.8)
    expect([...levels].sort((a, b) => b - a)).toEqual(levels)
    expect(levels[3]).toBeGreaterThan(0.25)
  })
})

describe('the test trade', () => {
  it('has the price impact the swap page would show, before and after', () => {
    const sample = getSampleTrade(pool(1000, 4000), [amount(A, 1000), amount(B, 4000)])!
    expect(sample.sold.toExact()).toBe('50')
    const impact = (pair: Pair) =>
      Number(
        computeTradePriceBreakdown(
          new Trade(new Route([pair], A, B), amount(A, 50), TradeType.EXACT_INPUT),
        ).priceImpactWithoutFee!.toFixed(4),
      )
    expect(sample.before).toBe(impact(pool(1000, 4000)))
    expect(sample.after).toBe(impact(pool(2000, 8000)))
    expect(sample.after).toBeLessThan(sample.before!)
  })

  it('has nothing to compare with in a new pool', () => {
    ;[null, pool(0, 0)].forEach((pair) => {
      const sample = getSampleTrade(pair, [amount(A, 100), amount(B, 7)])!
      expect(sample.before).toBeNull()
      expect(sample.sold.toExact()).toBe('5')
      expect(sample.after).toBeGreaterThan(4)
    })
  })

  it('gives up on dust', () => {
    const dust = (of: Token) => CurrencyAmount.fromRawAmount(of, 3n)
    expect(getSampleTrade(null, [dust(A), dust(B)])).toBeNull()
  })

  it('splashes less for a smaller impact, and meets the steps of the swap page', () => {
    expect(getSampleReaction(3)).toEqual({ ...REACTIONS[2], level: 1 })
    expect(getSampleReaction(80)).toEqual({ ...REACTIONS[4], level: 1 })
    const drops = [0, 0.5, 2, 2.4, 4, 4.8, 9].map((impact) => getSampleReaction(impact).drops)
    expect([...drops].sort((a, b) => a - b)).toEqual(drops)
    expect(new Set(drops).size).toBe(drops.length)
  })
})

describe('the clock', () => {
  const rest: SpringsTarget = {
    radius: 1,
    openings: [0, 0],
    level: 0.62,
    markLevel: 0.62,
    openLilies: 0,
    split: 0.5,
    ratio: 1,
    test: null,
  }
  const deposit: SpringsTarget = { ...rest, openings: [0.5, 0.5], level: 0.8, markLevel: 0.8, openLilies: 4 }
  const FRAME = 1 / 60
  const run = (clock: ReturnType<typeof createSpringsClock>, target: SpringsTarget, seconds: number) => {
    let moving = true
    for (let time = 0; time < seconds; time += FRAME) moving = clock.step(target, FRAME)
    return moving
  }

  it('rests when nothing changes, and again after a deposit', () => {
    const clock = createSpringsClock(rest)
    expect(run(clock, rest, 0.1)).toBe(false)
    expect(run(clock, deposit, 1)).toBe(true)
    expect(run(clock, deposit, 8)).toBe(false)
    expect(clock.motion).toMatchObject({ openings: [0.5, 0.5], level: 0.8, openLilies: 4, mark: 0 })
  })

  it('shows the mark and moves the sun with the price', () => {
    const clock = createSpringsClock(deposit)
    run(clock, { ...deposit, ratio: 2, split: 1 / 3, level: 0.6 }, 6)
    expect(clock.motion).toMatchObject({ mark: 1, sun: -1, level: 0.6, markLevel: 0.8 })
    run(clock, { ...deposit, ratio: 0.5 }, 6)
    expect(clock.motion.sun).toBe(1)
  })

  it('plays the trade without the deposit, then with it', () => {
    const clock = createSpringsClock(deposit)
    run(clock, deposit, 8)
    const [before, after] = [getSampleReaction(4.7), getSampleReaction(2.4)]
    const target = { ...deposit, test: { key: '1', coinRadius: 0.4, before, after, levelBefore: 0.62 } }

    const splashes: { phase: string | null; drops: number; lilies: number }[] = []
    let last: unknown = null
    for (let time = 0; time < 9; time += FRAME) {
      clock.step(target, FRAME)
      const { splash } = clock.motion.pond
      if (splash && !last) {
        splashes.push({ phase: clock.motion.phase, drops: splash.drops, lilies: Math.round(clock.motion.openLilies) })
      }
      last = splash
    }
    expect(splashes).toEqual([
      { phase: 'before', drops: before.drops, lilies: 0 },
      { phase: 'after', drops: after.drops, lilies: 4 },
    ])
    expect(clock.motion.phase).toBeNull()
    expect(clock.motion.level).toBe(0.8)
    // The streams run a little longer.
    expect(run(clock, target, 4)).toBe(false)
  })

  it('skips the first drop when there was no pool', () => {
    const clock = createSpringsClock(rest)
    const test = { key: '1', coinRadius: 0.4, before: null, after: getSampleReaction(4), levelBefore: 0 }
    clock.step({ ...rest, test }, FRAME)
    expect(clock.motion.phase).toBe('after')
  })

  it('has a still frame', () => {
    const clock = createSpringsClock(rest)
    clock.settle({ ...deposit, ratio: 3 })
    expect(clock.motion).toMatchObject({ openings: [0.5, 0.5], level: 0.8, mark: 1, sun: -1, phase: null })
    expect(clock.motion.pond.coinRadius).toBe(0)
  })
})
