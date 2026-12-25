/* eslint-disable no-param-reassign -- the simulation moves its coins in place, many times per frame */
/**
 * The motion of the coin burst, in pixels, with y pointing up and the middle
 * of the viewport at 0. Knows nothing about three.js, so it can be tested.
 *
 * Coins are thrown up from the button, fall, bounce once on the bottom edge
 * of the viewport, then fly to the wallet button.
 */

export const BURST_SECONDS = 1.6
const FLY_SECONDS = 0.52
/** The first coin leaves for the wallet here, the last one just in time to arrive at BURST_SECONDS. */
const FLY_FROM = 0.92
/** An average coin reaches the floor after this long, wherever the button is. */
const FALL_SECONDS = 0.68
const RESTITUTION = 0.4
/** Part of the sideways speed kept in the bounce. */
const FLOOR_GRIP = 0.6

const MIN_COINS = 12
const MAX_COINS = 40
/** From this many tokens on, a harvest gets MAX_COINS. */
const MAX_COINS_AMOUNT = 1000

export interface Point {
  x: number
  y: number
}

export interface Viewport {
  width: number
  height: number
}

export interface BurstCoin extends Point {
  z: number
  vx: number
  vy: number
  /** Radians, then radians per second. */
  tilt: number
  spin: number
  tiltSpeed: number
  spinSpeed: number
  radius: number
  scale: number
  bounces: number
  flyAt: number
  /** Where and how fast it was when it left for the wallet. */
  takeOff?: Point & { vx: number; vy: number }
}

export interface Burst {
  coins: BurstCoin[]
  time: number
  gravity: number
  floor: number
  /** How far a coin can go to the left and right. */
  wall: number
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

/** 12 coins for next to nothing, 40 from 1000 tokens on, growing with the log of the amount. */
export const getCoinCount = (amount: number): number => {
  if (!(amount > 0)) return MIN_COINS
  const share = Math.log10(1 + amount) / Math.log10(1 + MAX_COINS_AMOUNT)
  return Math.round(MIN_COINS + (MAX_COINS - MIN_COINS) * Math.min(share, 1))
}

/** Gravity for which a throw that rises by `rise`, then falls to `drop` below its start, takes `seconds`. */
const getGravity = (rise: number, drop: number, seconds: number): number =>
  ((Math.sqrt(2 * rise) + Math.sqrt(2 * (rise + drop))) / seconds) ** 2

export const createBurst = (
  origin: Point,
  viewport: Viewport,
  count: number,
  radius: number,
  random: () => number = Math.random,
): Burst => {
  const halfWidth = viewport.width / 2 - radius
  const floor = -viewport.height / 2 + radius
  const ceiling = viewport.height / 2 - radius
  // The button may have been scrolled out of view while the transaction was pending.
  const start = { x: clamp(origin.x, -halfWidth, halfWidth), y: clamp(origin.y, floor, ceiling) }

  const rise = clamp(viewport.height * 0.2, 80, 200)
  const gravity = getGravity(rise, start.y - floor, FALL_SECONDS)
  const reach = Math.min(viewport.width * 0.4, 420)

  const coins = Array.from({ length: count }, (_, i): BurstCoin => {
    const across = ((i + random()) / count) * 2 - 1
    const landing = clamp(start.x + across * reach, -halfWidth, halfWidth)
    return {
      ...start,
      z: (random() - 0.5) * 300,
      vx: (landing - start.x) / FALL_SECONDS,
      vy: Math.sqrt(2 * gravity * rise * (0.6 + random() * 0.7)),
      tilt: random() * Math.PI * 2,
      spin: random() * Math.PI * 2,
      tiltSpeed: (random() < 0.5 ? -1 : 1) * (6 + random() * 9),
      spinSpeed: (random() - 0.5) * 10,
      radius: radius * (0.8 + random() * 0.4),
      scale: 1,
      bounces: 0,
      flyAt: FLY_FROM + (BURST_SECONDS - FLY_SECONDS - FLY_FROM) * random(),
    }
  })
  return { coins, time: 0, gravity, floor, wall: halfWidth }
}

const fall = (coin: BurstCoin, dt: number, { gravity, floor, wall }: Burst) => {
  coin.vy -= gravity * dt
  coin.x += coin.vx * dt
  coin.y += coin.vy * dt
  if (Math.abs(coin.x) > wall) {
    coin.x = Math.sign(coin.x) * wall
    coin.vx *= -RESTITUTION
  }
  if (coin.y > floor || coin.vy > 0) return
  coin.y = floor
  // One bounce, then it stays down until it leaves for the wallet.
  coin.vy = coin.bounces === 0 ? -coin.vy * RESTITUTION : 0
  coin.vx *= FLOOR_GRIP
  coin.bounces += 1
}

const fly = (coin: BurstCoin, time: number, target: Point) => {
  coin.takeOff ??= { x: coin.x, y: coin.y, vx: coin.vx, vy: coin.vy }
  const { takeOff } = coin
  const progress = clamp((time - coin.flyAt) / FLY_SECONDS, 0, 1)
  // Slow to leave, fast to arrive.
  const t = progress ** 1.7
  // An arc: it first swings out sideways, further the longer the way.
  const control = {
    x: takeOff.x + (target.x - takeOff.x) * 0.15 + takeOff.vx * 0.2,
    y: takeOff.y + (target.y - takeOff.y) * 0.65,
  }
  const rest = 1 - t
  coin.x = rest * rest * takeOff.x + 2 * rest * t * control.x + t * t * target.x
  coin.y = rest * rest * takeOff.y + 2 * rest * t * control.y + t * t * target.y
  coin.scale = progress === 1 ? 0 : 1 - 0.7 * t
}

/** Moves every coin by `dt` seconds. Keep steps small (1/120 s): this is a plain Euler integration. */
export const stepBurst = (burst: Burst, dt: number, target: Point): void => {
  burst.time += dt
  burst.coins.forEach((coin) => {
    coin.tilt += coin.tiltSpeed * dt
    coin.spin += coin.spinSpeed * dt
    if (burst.time < coin.flyAt) fall(coin, dt, burst)
    else fly(coin, burst.time, target)
  })
}

export const hasLanded = ({ coins }: Burst): boolean => coins.some(({ scale }) => scale === 0)
export const isBurstOver = ({ time }: Burst): boolean => time >= BURST_SECONDS
