import BigNumber from 'bignumber.js'
import { Token } from 'config/constants/types'
import { getEarnings } from 'components/PoolList/earnings'

const token = { symbol: 'USDX', decimals: 6 } as Token

describe('getEarnings', () => {
  it('uses the decimals of the token', () => {
    const earnings = getEarnings('1234567', token, 2)

    expect(earnings.hasEarnings).toBe(true)
    expect(earnings.amount).toBe(1.234567)
    expect(earnings.dollarValue).toBeCloseTo(2.469134)
    expect(earnings.fullBalance).toBe('1.234567')
  })

  it('has nothing to harvest while the wallet data is missing', () => {
    const earnings = getEarnings(undefined, token, 2)

    expect(earnings.hasEarnings).toBe(false)
    expect(earnings.amount).toBe(0)
    expect(earnings.dollarValue).toBe(0)
  })

  it('has no dollar value without a price', () => {
    expect(getEarnings(new BigNumber(1e6), token, undefined).dollarValue).toBe(0)
  })
})
