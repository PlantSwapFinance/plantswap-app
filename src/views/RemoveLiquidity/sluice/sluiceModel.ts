import { getOpenLilies } from 'components/Pond/lilies'

/** Taking liquidity out, as water that leaves a pond for two buckets. No three.js here. */

/** What is left of someone's share of the pool. The pool shrinks too, so it is more than the part that stays. */
export const getRemainingShare = (share: number, part: number): number => {
  const left = 1 - share * part
  return left > 0 ? (share * (1 - part)) / left : 0
}

export interface SluiceTarget {
  radius: number
  /** How far the sluice is up, 0 to 1. */
  opening: number
  /** Water in the pond and in each bucket, 0 to 1. */
  level: number
  buckets: number
  openLilies: number
}

/** A pond that is not quite full, so its shore shows. */
const FULL = 0.9

/** `part` is what is taken out, 0 to 1. Both tokens leave in the same part, so the buckets fill together. */
export const getSluiceTarget = (radius: number, share: number, part: number): SluiceTarget => ({
  radius,
  opening: part > 0 ? 0.2 + 0.8 * part : 0,
  level: FULL * (1 - part),
  buckets: part,
  openLilies: getOpenLilies(getRemainingShare(share, part)),
})
