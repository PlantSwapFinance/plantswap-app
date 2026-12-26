import { isAddress } from 'ethers'
import { ContextApi } from 'contexts/Localization/types'

/** What the owner sets on a pool, as typed in the form. */
export interface PoolSettings {
  allocPoint: string
  /** In basis points: 100 is 1%. */
  depositFeeBP: string
  /** Updates the rewards of every pool first, so the new allocation does not apply to past blocks. */
  withUpdate: boolean
}

export type PoolSettingsErrors = Partial<Record<'allocPoint' | 'depositFeeBP', string>>

const MAX_FEE_BP = 10000

// The contract takes integers: "1.5" or "1e3" only fail once the transaction is built.
const isWholeNumber = (value: string) => /^\d+$/.test(value)

export const getPoolSettingsErrors = (
  { allocPoint, depositFeeBP }: PoolSettings,
  t: ContextApi['t'],
): PoolSettingsErrors => {
  const errors: PoolSettingsErrors = {}

  if (allocPoint === '') {
    errors.allocPoint = t('%field% is required', { field: 'Allocation points' })
  } else if (!(Number(allocPoint) >= 0)) {
    errors.allocPoint = t('%field% must be >= 0', { field: 'Allocation points' })
  } else if (!isWholeNumber(allocPoint)) {
    errors.allocPoint = t('%field% must be a whole number', { field: 'Allocation points' })
  }

  if (depositFeeBP === '') {
    errors.depositFeeBP = t('%field% is required', { field: 'Deposit fee (BP)' })
  } else if (!(Number(depositFeeBP) >= 0 && Number(depositFeeBP) <= MAX_FEE_BP)) {
    errors.depositFeeBP = t('%field% must be between 0 and 10000', { field: 'Deposit fee (BP)' })
  } else if (!isWholeNumber(depositFeeBP)) {
    errors.depositFeeBP = t('%field% must be a whole number', { field: 'Deposit fee (BP)' })
  }

  return errors
}

export const getLpTokenError = (lpTokenAddress: string, t: ContextApi['t']): string | undefined => {
  if (!lpTokenAddress) return t('%field% is required', { field: 'LP Token Address' })
  if (!isAddress(lpTokenAddress)) return t('%field% is not a valid address', { field: 'LP Token Address' })
  return undefined
}
