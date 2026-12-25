import { clamp01, getPoolSize, logPosition } from './pondModel'

/** Water lilies that open with the share of a pool someone has. No three.js here. */

export const LILY_COUNT = 8
/** The first lily starts to open at a 0.01% share of the pool, the last one is open at 100%. */
const SHARE_POWERS = [-4, 0] as const

/** Where a share of the pool lies on that scale, 0 to 1. */
export const getSharePosition = (share: number): number => logPosition(share, ...SHARE_POWERS)

/** How many lilies are open for a share of the pool, 0 to 1. Each one stands for about three times the share before. */
export const getOpenLilies = (share: number): number => LILY_COUNT * getSharePosition(share)

/** How far one lily is open. They open one after the other. */
export const getLilyOpening = (openLilies: number, index: number): number => clamp01(openLilies - index)

/** Even a small pool needs room for its lilies, so ponds with lilies differ less than those of the swap page. */
export const getSharePondRadius = (poolUsd: number | undefined): number => 1.4 + 0.6 * getPoolSize(poolUsd)

/** Where they float: around the pond, starting in front, and clear of the middle where a coin lands. */
export const LILIES = [1.95, 0.95, 2.75, 0.2, 3.5, 5.75, 4.3, 5.05].map((angle, i) => ({
  angle,
  part: 0.68 + 0.08 * (i % 2),
  size: 0.145 + 0.02 * (i % 3),
}))
