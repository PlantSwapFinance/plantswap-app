import { formatUnits, parseUnits } from 'ethers'
import { getPoolApr } from 'utils/apr'

const PLANT_DECIMALS = 18

export interface FixedTermPosition {
  /** Index of the position in the contract, needed to withdraw it */
  id: number
  amount: bigint
  /** Unix timestamp, in seconds */
  unlockTime: number
}

/** The amount typed, in wei, or null when it is not a positive number PLANT can represent. */
export const parsePlantAmount = (value: string): bigint | null => {
  try {
    const amount = parseUnits(value.trim(), PLANT_DECIMALS)
    return amount > 0n ? amount : null
  } catch {
    return null
  }
}

/** The positions not withdrawn yet, the first to unlock first. The contract keeps withdrawn ones with an amount of 0. */
export const getOpenPositions = (positions: { amount: bigint; unlockTime: bigint }[]): FixedTermPosition[] =>
  positions
    .map(({ amount, unlockTime }, id) => ({ id, amount, unlockTime: Number(unlockTime) }))
    .filter(({ amount }) => amount > 0n)
    .sort((a, b) => a.unlockTime - b.unlockTime)

export const isUnlocked = ({ unlockTime }: FixedTermPosition, released: boolean, nowSeconds: number): boolean =>
  released || nowSeconds >= unlockTime

interface EmissionShare {
  allocPoint: bigint
  totalAllocPoint: bigint
  plantPerBlock: bigint
  totalStaked: bigint
}

/** APR in %, null while nothing is staked. PLANT is staked and earned, so its price does not matter. */
export const getFixedTermApr = (
  { allocPoint, totalAllocPoint, plantPerBlock, totalStaked }: EmissionShare,
  blocksPerYear: number,
): number | null => {
  if (totalAllocPoint === 0n) return null
  const gardenPerBlock = Number(formatUnits((plantPerBlock * allocPoint) / totalAllocPoint, PLANT_DECIMALS))
  return getPoolApr(1, 1, Number(formatUnits(totalStaked, PLANT_DECIMALS)), gardenPerBlock, blocksPerYear)
}
