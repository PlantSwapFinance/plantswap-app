import { getBlocksPerYear, measureSecondsPerBlock } from 'utils/blockTime'
import { simpleRpcProvider } from 'utils/providers'

const mockBlocks = (secondsPerBlock: number) =>
  jest.spyOn(simpleRpcProvider, 'getBlock').mockImplementation((async (block: number | 'latest') => {
    const number = block === 'latest' ? 1000000 : block
    return { number, timestamp: number * secondsPerBlock }
  }) as never)

describe('blockTime', () => {
  it('converts a block time to blocks per year', () => {
    expect(getBlocksPerYear(3)).toBe(10512000)
    expect(getBlocksPerYear(0.45)).toBeCloseTo(70080000)
  })

  it('measures the block time from two blocks', async () => {
    mockBlocks(0.45)
    expect(await measureSecondsPerBlock()).toBeCloseTo(0.45)
  })

  it('rejects a block time that is not positive', async () => {
    mockBlocks(0)
    await expect(measureSecondsPerBlock()).rejects.toThrow('Unexpected block time')
  })
})
