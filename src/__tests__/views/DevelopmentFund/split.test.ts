import {
  BURN_ISOLATED_WALLET,
  DEVELOPMENT_FUND_WALLET,
  PLANTSWAP_MAIN_WALLET,
  TREE_PLANTING_WALLET,
} from 'config/constants/fundWallets'
import {
  formatAmount,
  isPoolSetting,
  toDateInput,
  toTimestamp,
  validateAmount,
} from 'views/DevelopmentFund/Split/format'
import { PLANT_ADDRESS } from 'views/DevelopmentFund/Split/routerQuotes'
import { sortTokens } from 'views/DevelopmentFund/Split/tokenRows'
import { NATIVE_TOKEN, TokenBalance } from 'views/DevelopmentFund/Split/useWalletTokenBalances'
import { findMode, Mode } from 'views/DevelopmentFund/Split/wallets'

const token = (address: string, symbol: string, change: Partial<TokenBalance> = {}): TokenBalance => ({
  address,
  symbol,
  decimals: 18,
  logos: [],
  balance: 10n ** 18n,
  ...change,
})

describe('fund wallets', () => {
  it('finds the tab of a wallet whatever its case', () => {
    expect(findMode(BURN_ISOLATED_WALLET.toLowerCase())).toBe(Mode.BURN)
    expect(findMode(TREE_PLANTING_WALLET)).toBe(Mode.TREE_PLANTING)
    expect(findMode(PLANTSWAP_MAIN_WALLET)).toBe(Mode.OPERATING_EXPENSES)
  })

  it('falls back to the Development Fund', () => {
    expect(findMode()).toBe(Mode.DEVELOPMENT_FUND)
    expect(findMode('0x1')).toBe(Mode.DEVELOPMENT_FUND)
    expect(findMode(DEVELOPMENT_FUND_WALLET)).toBe(Mode.DEVELOPMENT_FUND)
  })
})

describe('sortTokens', () => {
  const bnb = token(NATIVE_TOKEN, 'BNB')
  const plant = token(PLANT_ADDRESS, 'PLANT')
  const cake = token('0xcake', 'CAKE')
  const lp = token('0xlp', 'LP', { isLp: true })
  const usd = { [NATIVE_TOKEN]: 600, [PLANT_ADDRESS]: 1, '0xcake': 3, '0xlp': 9 }
  const quotes = { '0xcake': { path: [], amountOut: 5n * 10n ** 18n } }
  const symbols = (key: Parameters<typeof sortTokens>[1]['key'], direction: 'asc' | 'desc') =>
    sortTokens([bnb, plant, cake, lp], { key, direction }, usd, quotes).map(({ symbol }) => symbol)

  it('sorts the balances by USD value', () => {
    expect(symbols('balance', 'desc')).toEqual(['BNB', 'LP', 'CAKE', 'PLANT'])
  })

  it('keeps the rows without a value last in both directions', () => {
    expect(symbols('trees', 'asc')).toEqual(['PLANT', 'CAKE', 'LP', 'BNB'])
    expect(symbols('trees', 'desc')).toEqual(['LP', 'CAKE', 'PLANT', 'BNB'])
    expect(symbols('buys', 'desc')).toEqual(['CAKE', 'BNB', 'PLANT', 'LP'])
    expect(symbols('burned', 'asc')).toEqual(['PLANT', 'CAKE', 'BNB', 'LP'])
  })
})

describe('format', () => {
  it('shows a dust amount as such', () => {
    expect(formatAmount(1n, 18)).toBe('<0.000001')
    expect(formatAmount(0n, 18)).toBe('0')
  })

  it('reads back the date it wrote', () => {
    const timestamp = 1700000040n
    expect(toTimestamp(toDateInput(timestamp))).toBe(timestamp)
    expect(toDateInput(0n)).toBe('')
    expect(toTimestamp('')).toBe(0n)
  })

  it('validates amounts and pool settings', () => {
    expect(validateAmount('0')).toBeNull()
    expect(validateAmount('-1')).toBe('Must be positive')
    expect(validateAmount('abc')).toBe('Not a number')
    expect(isPoolSetting('100', '10000')).toBe(true)
    expect(isPoolSetting('100', '10001')).toBe(false)
    expect(isPoolSetting('1.5', '0')).toBe(false)
  })
})
