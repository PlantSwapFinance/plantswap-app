import type { Contract } from 'ethers'
import { MaxUint256 } from 'ethers'
import { ChainId, Token } from '@pancakeswap/sdk'
import { LiquiditySide, applySlippage, createZapRouter } from 'components/PoolModals/Zap/zapRouter'
import { matchReserves } from 'components/PoolModals/Zap/useZapIntoLp'
import { ROUTER_ADDRESS } from 'config/constants'

const ACCOUNT = '0x00000000000000000000000000000000000000aa'
const LP = '0x00000000000000000000000000000000000000bb'
const DEADLINE = 1_700_000_000n
const GAS = 100_000n

const plant = new Token(ChainId.BSC, '0x0000000000000000000000000000000000000001', 18, 'PLANT')
const usdt = new Token(ChainId.BSC, '0x0000000000000000000000000000000000000002', 6, 'USDT')

/** Records what is sent, in order. Reads answer from `reads`. */
const createFakes = (reads: { allowance?: bigint; lpBalances?: bigint[] } = {}) => {
  const log: unknown[] = []
  const lpBalances = [...(reads.lpBalances ?? [0n, 5n * 10n ** 18n])]
  const sender = (contract: string, method: string) =>
    Object.assign(
      async (...args: unknown[]) => {
        log.push([contract, method, ...args])
        return { hash: `${contract}.${method}`, wait: async () => log.push(['mined', method]) }
      },
      { estimateGas: async () => GAS },
    )
  const router = {
    addLiquidity: sender('router', 'addLiquidity'),
    addLiquidityETH: sender('router', 'addLiquidityETH'),
  }
  const getErc20 = (address: string) => ({
    balanceOf: async () => lpBalances.shift(),
    allowance: async () => reads.allowance ?? 0n,
    approve: sender(address, 'approve'),
  })
  const summaries: (string | undefined)[] = []
  const zapRouter = createZapRouter({
    router: router as unknown as Contract,
    getErc20: getErc20 as unknown as (address: string) => Contract,
    account: ACCOUNT,
    deadline: DEADLINE,
    slippageBips: 50,
    addTransaction: (_, data) => summaries.push(data?.summary),
  })
  return { ...zapRouter, log, summaries }
}

const side = (token: Token, amount: bigint, isNative = false): LiquiditySide => ({
  token,
  amount,
  isNative,
  symbol: isNative ? 'BNB' : (token.symbol as string),
})

const gasLimit = (GAS * 11000n) / 10000n

describe('applySlippage', () => {
  it('takes the basis points off, rounded down', () => {
    expect(applySlippage(10_000n, 50)).toBe(9_950n)
    expect(applySlippage(3n, 50)).toBe(2n)
    expect(applySlippage(10_000n, 0)).toBe(10_000n)
  })
})

describe('createZapRouter', () => {
  it('approves once, and waits for it', async () => {
    const { ensureAllowance, log, summaries } = createFakes({ allowance: 9n })
    await ensureAllowance(plant, 10n)
    expect(log).toEqual([
      [plant.address, 'approve', ROUTER_ADDRESS, MaxUint256, { gasLimit }],
      ['mined', 'approve'],
    ])
    expect(summaries).toEqual(['Approve PLANT'])
  })

  it('skips an approval that already covers the amount', async () => {
    const { ensureAllowance, log } = createFakes({ allowance: 10n })
    await ensureAllowance(plant, 10n)
    expect(log).toEqual([])
  })

  it('adds two tokens with the minimum of each side', async () => {
    const { addLiquidity, log, summaries } = createFakes()
    const amount = await addLiquidity(LP, side(plant, 2n * 10n ** 18n), side(usdt, 1_000_000n))
    expect(amount).toBe('5.0')
    expect(log[0]).toEqual([
      'router',
      'addLiquidity',
      plant.address,
      usdt.address,
      2n * 10n ** 18n,
      1_000_000n,
      1_990_000_000_000_000_000n,
      995_000n,
      ACCOUNT,
      DEADLINE,
      { gasLimit },
    ])
    expect(summaries).toEqual(['Add 2.0 PLANT and 1.0 USDT'])
  })

  it.each([
    ['first', [side(plant, 1_000n, true), side(usdt, 400n)]],
    ['second', [side(usdt, 400n), side(plant, 1_000n, true)]],
  ] as const)('sends BNB as value when it is the %s side', async (_, [sideA, sideB]) => {
    const { addLiquidity, log } = createFakes()
    await addLiquidity(LP, sideA, sideB)
    expect(log[0]).toEqual([
      'router',
      'addLiquidityETH',
      usdt.address,
      400n,
      398n,
      995n,
      ACCOUNT,
      DEADLINE,
      { value: 1_000n, gasLimit },
    ])
  })

  it('returns only the LP tokens that are new, and stops when none came', async () => {
    const { addLiquidity } = createFakes({ lpBalances: [10n ** 18n, 3n * 10n ** 18n] })
    expect(await addLiquidity(LP, side(plant, 1n), side(usdt, 1n))).toBe('2.0')

    const none = createFakes({ lpBalances: [7n, 7n] })
    await expect(none.addLiquidity(LP, side(plant, 1n), side(usdt, 1n))).rejects.toThrow('No LP tokens were received')
  })
})

describe('matchReserves', () => {
  it('uses all of the side that runs out first', () => {
    expect(matchReserves([100n, 300n], [10n, 20n])).toEqual([100n, 200n])
    expect(matchReserves([100n, 100n], [10n, 20n])).toEqual([50n, 100n])
  })

  it('keeps both amounts for a pair without reserves', () => {
    expect(matchReserves([100n, 300n], [0n, 0n])).toEqual([100n, 300n])
  })
})
