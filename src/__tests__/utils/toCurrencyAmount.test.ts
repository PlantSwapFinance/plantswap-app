import { Ether } from 'constants/ether'
import { BUSD } from 'config/constants/tokens'
import { toCurrencyAmount } from 'utils/toCurrencyAmount'

describe('toCurrencyAmount', () => {
  it('keeps a balance of zero apart from one that is not read yet', () => {
    expect(toCurrencyAmount(BUSD[56], 0n)?.quotient).toBe(0n)
    expect(toCurrencyAmount(Ether, 0n)?.quotient).toBe(0n)
    expect(toCurrencyAmount(BUSD[56], undefined)).toBeUndefined()
  })

  it('keeps every wei of a balance', () => {
    expect(toCurrencyAmount(BUSD[56], 123456789012345678901n)?.quotient).toBe(123456789012345678901n)
  })
})
