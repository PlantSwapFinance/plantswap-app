import type { Pair, Token } from '@pancakeswap/sdk'
import type { FarmLpPosition } from '../hooks/useFarmLpPositions'

/** Someone's positions as small ponds in rows. No three.js here: the page places its buttons with these numbers too. */

/** Each pond has its own ground, water and plants, so more of them would draw too much. The list shows all of them. */
export const MAX_PONDS = 6

/** The part of the pool that the example shows. */
export const EXAMPLE_SHARE = 0.05

/** Room for one island and the name below it, in the units of the scene. */
export const CELL = { width: 6.1, height: 6.2 }

export const getGrid = (count: number): { columns: number; rows: number } => {
  const columns = count > 1 ? 2 : 1
  return { columns, rows: Math.max(Math.ceil(count / columns), 1) }
}

/** The middle of a pond's cell, right and up from the middle of the stage. */
export const getCellPlace = (index: number, count: number): { right: number; up: number } => {
  const { columns, rows } = getGrid(count)
  return {
    right: ((index % columns) - (columns - 1) / 2) * CELL.width,
    up: ((rows - 1) / 2 - Math.floor(index / columns)) * CELL.height,
  }
}

export interface PondPosition {
  /** Address of the LP token. */
  id: string
  tokens: [Token, Token]
  /** LP tokens staked in our farms, in wei. The wallet's own come on top. */
  staked: bigint
  /** Where the position is in the list: a card of its own, or one of the farm cards. */
  list: 'wallet' | 'farm'
}

const toWei = (position: FarmLpPosition): bigint => BigInt(position.stakedBalance.toFixed(0))

/**
 * One pond per pool, in the order of the list: first what the wallet holds, then what is only staked.
 * LP tokens of an older exchange version have no pool here to read, so they stay in the list only.
 */
export const getPondPositions = (
  pairs: Pair[],
  farmPositions: FarmLpPosition[],
  getTokens: (position: FarmLpPosition) => [Token, Token],
): PondPosition[] => {
  const ponds = new Map<string, PondPosition>()
  pairs.forEach((pair) => {
    const id = pair.liquidityToken.address
    ponds.set(id.toLowerCase(), { id, tokens: [pair.token0, pair.token1], staked: 0n, list: 'wallet' })
  })
  farmPositions
    .filter(({ isSupportedPair }) => isSupportedPair)
    .forEach((position) => {
      const key = position.lpAddress.toLowerCase()
      const known = ponds.get(key)
      if (known) known.staked += toWei(position)
      else
        ponds.set(key, { id: position.lpAddress, tokens: getTokens(position), staked: toWei(position), list: 'farm' })
    })
  return [...ponds.values()]
}

/** The element of the list a pond leads to. */
export const getCardId = ({ id, list }: Pick<PondPosition, 'id' | 'list'>): string =>
  `${list}-position-${id.toLowerCase()}`
