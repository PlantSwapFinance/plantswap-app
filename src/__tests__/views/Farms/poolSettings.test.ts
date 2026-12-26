import { getLpTokenError, getPoolSettingsErrors } from 'views/Farms/components/ManageFarmsModal/poolSettings'

const t = (key: string, data: Record<string, unknown> = {}) => key.replace('%field%', String(data.field))
const errorsOf = (allocPoint: string, depositFeeBP: string) =>
  getPoolSettingsErrors({ allocPoint, depositFeeBP, withUpdate: true }, t)

describe('getPoolSettingsErrors', () => {
  it('accepts whole numbers, and a fee of up to 100%', () => {
    expect(errorsOf('0', '0')).toEqual({})
    expect(errorsOf('1275', '10000')).toEqual({})
  })

  it('requires both values', () => {
    expect(errorsOf('', '')).toEqual({
      allocPoint: 'Allocation points is required',
      depositFeeBP: 'Deposit fee (BP) is required',
    })
  })

  it('refuses what the contract cannot take', () => {
    expect(errorsOf('-1', '10001')).toEqual({
      allocPoint: 'Allocation points must be >= 0',
      depositFeeBP: 'Deposit fee (BP) must be between 0 and 10000',
    })
    expect(errorsOf('1.5', '1e2')).toEqual({
      allocPoint: 'Allocation points must be a whole number',
      depositFeeBP: 'Deposit fee (BP) must be a whole number',
    })
  })
})

describe('getLpTokenError', () => {
  it('requires a valid address', () => {
    expect(getLpTokenError('', t)).toBe('LP Token Address is required')
    expect(getLpTokenError('0x123', t)).toBe('LP Token Address is not a valid address')
    expect(getLpTokenError('0x79268898de0f8c67ad73d9e33534d9874411aaaa', t)).toBeUndefined()
  })
})
