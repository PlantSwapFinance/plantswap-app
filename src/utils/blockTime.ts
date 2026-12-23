import { blockTimeSeconds } from 'config/content/snapshot.json'
import { simpleRpcProvider } from 'utils/providers'

export const SECONDS_PER_DAY = 86400
export const SECONDS_PER_YEAR = SECONDS_PER_DAY * 365

/** Used until the chain has been measured, and when it cannot be. Refreshed by `yarn content:snapshot`. */
export const DEFAULT_SECONDS_PER_BLOCK = blockTimeSeconds

/** Blocks sampled to measure the chain's block time. Block timestamps are in whole seconds, so a short sample is imprecise. */
const BLOCK_SAMPLE = 10000

/** Average seconds per block over the last blocks. BSC has shortened its block time several times, so it is never a constant. */
export const measureSecondsPerBlock = async (): Promise<number> => {
  const latest = await simpleRpcProvider.getBlock('latest')
  const earlier = await simpleRpcProvider.getBlock(latest.number - BLOCK_SAMPLE)
  const secondsPerBlock = (latest.timestamp - earlier.timestamp) / BLOCK_SAMPLE
  if (!(secondsPerBlock > 0)) throw new Error(`Unexpected block time: ${secondsPerBlock}`)
  return secondsPerBlock
}

export const getBlocksPerYear = (secondsPerBlock: number): number => SECONDS_PER_YEAR / secondsPerBlock
