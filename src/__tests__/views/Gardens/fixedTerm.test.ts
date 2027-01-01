import { Interface } from 'ethers'
import fixedTermGardenAbi from 'config/abi/fixedTermGarden.json'
import fixedTermGardens from 'config/constants/fixedTermGardens'
import { getFixedTermApr, getOpenPositions, isUnlocked, parsePlantAmount } from 'views/Gardens/fixedTerm/helpers'

const ONE = 10n ** 18n

describe('Fixed term gardens', () => {
  it('have the terms of the contracts, each with its own address once deployed', () => {
    expect(fixedTermGardens.map(({ days }) => days)).toEqual([182, 365, 1095])
    const addresses = fixedTermGardens.map(({ contractAddress }) => contractAddress[56].toLowerCase()).filter(Boolean)
    expect(new Set(addresses).size).toBe(addresses.length)
  })

  it('parses the amount typed', () => {
    expect(parsePlantAmount('1.5')).toBe((3n * ONE) / 2n)
    expect(parsePlantAmount(' 2 ')).toBe(2n * ONE)
    for (const value of ['', '0', '-1', 'abc', '1.2.3', '0.0000000000000000001']) {
      expect(parsePlantAmount(value)).toBeNull()
    }
  })

  it('keeps the contract ids of open positions and lists the next to unlock first', () => {
    const open = getOpenPositions([
      { amount: 0n, unlockTime: 50n },
      { amount: 3n, unlockTime: 200n },
      { amount: 2n, unlockTime: 100n },
    ])
    expect(open).toEqual([
      { id: 2, amount: 2n, unlockTime: 100 },
      { id: 1, amount: 3n, unlockTime: 200 },
    ])
  })

  it('reads positions as the contract encodes them', () => {
    const abi = new Interface(fixedTermGardenAbi)
    const encoded = abi.encodeFunctionResult('positionsOf', [[{ amount: 5n, unlockTime: 100n }]])
    const [positions] = abi.decodeFunctionResult('positionsOf', encoded)
    expect(getOpenPositions([...positions])).toEqual([{ id: 0, amount: 5n, unlockTime: 100 }])
  })

  it('unlocks at the end of the term, or when the garden is released', () => {
    const position = { id: 0, amount: 1n, unlockTime: 100 }
    expect(isUnlocked(position, false, 99)).toBe(false)
    expect(isUnlocked(position, false, 100)).toBe(true)
    expect(isUnlocked(position, true, 0)).toBe(true)
  })

  it('gives the APR from the share of the emission', () => {
    const emission = { allocPoint: 100n, totalAllocPoint: 2000n, plantPerBlock: ONE / 50n, totalStaked: 1000n * ONE }
    // 0.02 * 5% = 0.001 PLANT per block, 1000 a year for 1000 staked
    expect(getFixedTermApr(emission, 1_000_000)).toBeCloseTo(100)
    expect(getFixedTermApr({ ...emission, totalStaked: 0n }, 1_000_000)).toBeNull()
    expect(getFixedTermApr({ ...emission, totalAllocPoint: 0n }, 1_000_000)).toBeNull()
  })
})
