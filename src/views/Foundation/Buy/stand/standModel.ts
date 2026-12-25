import type { SaleComparison } from '../useSaleComparison'

/**
 * What the farm stand shows, worked out from the sale and the comparison. Pure
 * numbers: the scene draws them and the panel says them.
 */

/** Big, medium and small sacks, one crate each. */
export const SACK_KINDS = 3
/** A crate holds this many sacks before the big ones would spill over. */
export const CRATE_CAPACITY = 18
/** Sacks that fit on a pan. */
export const PAN_CAPACITY = 12

/** 1, 2 or 5 followed by zeros: the largest one that is not above `value`. */
const roundDown = (value: number): number => {
  const power = 10 ** Math.floor(Math.log10(value) + 1e-9)
  const lead = value / power
  return (lead >= 5 ? 5 : lead >= 2 ? 2 : 1) * power
}

/** PLANT in a sack of each kind, big first. Chosen so that the stock is about 8 to 20 big sacks. */
export const getSackSizes = (stock: number): number[] => {
  const big = stock > 0 ? roundDown(stock / 8) : 1000
  return [big, big / 5, big / 20]
}

/** Floating point leaves crumbs, so amounts are compared in millionths, as the form writes them. */
const floor6 = (value: number): number => Math.floor(value * 1e6 + 1e-3) / 1e6

/**
 * The stock in sacks. Some of it is always in small and medium sacks, like
 * change in a till, so that every crate has something to give.
 */
export const fillCrates = (stock: number, [big, medium, small]: number[]): number[] => {
  const smallSacks = Math.floor(floor6(stock) / small + 1e-6)
  const perMedium = Math.round(medium / small)
  const perBig = Math.round(big / medium)

  const keep = (sacks: number, perNext: number): [number, number] => {
    const kept = sacks < perNext ? sacks : (sacks % perNext) + perNext
    return [kept, (sacks - kept) / perNext]
  }
  const [smallKept, mediumSacks] = keep(smallSacks, perMedium)
  const [mediumKept, bigSacks] = keep(mediumSacks, perBig)
  return [Math.min(bigSacks, CRATE_CAPACITY), mediumKept, smallKept]
}

export interface Sack {
  kind: number
  /** Part of a full sack, for what is left after the small ones. */
  fill: number
}

/** The amount typed in as few sacks as possible, biggest first. The smallest ones stay off a pan that is full. */
export const loadPan = (amount: number, sizes: number[]): Sack[] => {
  const sacks: Sack[] = []
  let left = floor6(amount)
  sizes.forEach((size, kind) => {
    const count = Math.floor(left / size + 1e-9)
    for (let i = 0; i < count && sacks.length < PAN_CAPACITY; i++) sacks.push({ kind, fill: 1 })
    left = Math.max(floor6(left - count * size), 0)
  })
  if (left > 0 && sacks.length < PAN_CAPACITY)
    sacks.push({ kind: sizes.length - 1, fill: left / sizes[sizes.length - 1] })
  return sacks
}

/** One more sack in the amount, as the form would write it, and never more than the sale allows. */
export const addSack = (amount: string, size: number, limit: number): { amount: string; capped: boolean } => {
  const current = Number(amount) > 0 ? Number(amount) : 0
  const wanted = current + size
  const next = Math.max(Math.min(wanted, limit), 0)
  return { amount: next > 0 ? String(floor6(next)) : '', capped: wanted > limit }
}

/** Radians. Enough to see at once, and a dearer market tips it further. */
const MIN_TILT = 0.09
const MAX_TILT = 0.3
/** At this difference the scale is three quarters of the way down. */
const TILT_RATIO = 0.08

/** How far the beam leans. Positive lowers the pan of the sale. Level unless one of the two is cheaper. */
export const getTilt = ({ status, result }: Pick<SaleComparison, 'status' | 'result'>): number => {
  if (status !== 'ready' || !result || result.winner === 'even') return 0
  const lean = MIN_TILT + (MAX_TILT - MIN_TILT) * Math.tanh(Math.abs(result.ratio) / TILT_RATIO)
  return result.winner === 'sale' ? lean : -lean
}

export const COIN_COUNT = 40

/** Splits the coins like the contract splits the payment. A payee with any share gets at least one. */
export const shareCoins = (shares: number[], coins = COIN_COUNT): number[] => {
  const total = shares.reduce((sum, share) => sum + share, 0)
  if (total <= 0) return shares.map(() => 0)
  const exact = shares.map((share) => (share / total) * coins)
  const given = exact.map((value, i) => (shares[i] > 0 ? Math.max(Math.floor(value), 1) : 0))
  let left = coins - given.reduce((sum, value) => sum + value, 0)
  const byRemainder = exact.map((value, i) => ({ i, rest: value - given[i] })).sort((a, b) => b.rest - a.rest)
  for (let n = 0; left > 0; n = (n + 1) % byRemainder.length) {
    if (shares[byRemainder[n].i] > 0) {
      given[byRemainder[n].i] += 1
      left -= 1
    }
  }
  return given
}

export interface CoinPlace {
  jar: number
  /** Its place in the pile of that jar, from the bottom. */
  slot: number
}

/** In which order the coins roll: mixed, so that all jars fill up together. */
export const orderCoins = (counts: number[]): CoinPlace[] =>
  counts
    .flatMap((count, jar) => Array.from({ length: count }, (_, slot) => ({ jar, slot, when: (slot + 0.5) / count })))
    .sort((a, b) => a.when - b.when || a.jar - b.jar)
    .map(({ jar, slot }) => ({ jar, slot }))
