import { useEffect } from 'react'
import { getBlocksPerYear, measureSecondsPerBlock } from 'utils/blockTime'
import { simpleRpcProvider } from 'utils/providers'
import { BlockState } from '../types'
import { setBlock, setSecondsPerBlock, useBlockStore } from './store'

export const usePollBlockNumber = () => {
  useEffect(() => {
    const interval = setInterval(async () => {
      const blockNumber = await simpleRpcProvider.getBlockNumber()
      setBlock(blockNumber)
    }, 6000)

    return () => clearInterval(interval)
  }, [])
}

/** Measures the block time once. When it fails, the last recorded one stays in use. */
export const useMeasureBlockTime = () => {
  useEffect(() => {
    measureSecondsPerBlock()
      .then(setSecondsPerBlock)
      .catch((error) => console.warn('Could not measure the block time', error))
  }, [])
}

/** Blocks the chain makes in a year at its current pace. Turns a reward per block into an APR. */
export const useBlocksPerYear = (): number => {
  return useBlockStore((state) => getBlocksPerYear(state.secondsPerBlock))
}

export const useBlock = (): BlockState => {
  return useBlockStore()
}

export const useInitialBlock = (): number => {
  return useBlockStore((state) => state.initialBlock)
}