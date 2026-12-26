import { Contract, MaxUint256, TransactionResponse, formatUnits } from 'ethers'
import type { Token } from '@pancakeswap/sdk'
import { BIPS_BASE, ROUTER_ADDRESS } from 'config/constants'
import type { useTransactionAdder } from 'state/transactions/hooks'
import { calculateGasMargin } from 'utils'

/** The calls to the swap router that both ways to build and stake an LP token share. */

/** LP tokens of the exchange always have 18 decimals. */
const LP_DECIMALS = 18

/** The least that may come back, for an amount and the user's slippage. */
export const applySlippage = (amount: bigint, slippageBips: number): bigint =>
  (amount * (BIPS_BASE - BigInt(slippageBips))) / BIPS_BASE

const sendWithGasMargin = async (
  contract: Contract,
  method: string,
  args: unknown[],
  value?: bigint,
): Promise<TransactionResponse> => {
  const options = value && value > 0n ? { value } : {}
  const gasEstimate: bigint = await contract[method].estimateGas(...args, options)
  return contract[method](...args, { ...options, gasLimit: calculateGasMargin(gasEstimate) })
}

/** One side of the pair in an `addLiquidity` call. */
export interface LiquiditySide {
  token: Token
  amount: bigint
  /** Paid in BNB, for a WBNB side. */
  isNative: boolean
  /** Named in the transaction list. */
  symbol: string
}

export interface ZapRouterConfig {
  router: Contract
  /** The token contract at an address, with the user as signer. */
  getErc20: (address: string) => Contract
  account: string
  deadline: bigint
  slippageBips: number
  addTransaction: ReturnType<typeof useTransactionAdder>
}

export const createZapRouter = ({
  router,
  getErc20,
  account,
  deadline,
  slippageBips,
  addTransaction,
}: ZapRouterConfig) => {
  const balanceOf = async (address: string): Promise<bigint> => getErc20(address).balanceOf(account)

  /** Approves the router for a token, unless it may already spend the amount. */
  const ensureAllowance = async (token: Token, amount: bigint): Promise<void> => {
    const contract = getErc20(token.address)
    const allowance: bigint = await contract.allowance(account, ROUTER_ADDRESS)
    if (allowance >= amount) return
    const response = await sendWithGasMargin(contract, 'approve', [ROUTER_ADDRESS, MaxUint256])
    addTransaction(response, {
      summary: `Approve ${token.symbol}`,
      approval: { tokenAddress: token.address, spender: ROUTER_ADDRESS },
    })
    await response.wait()
  }

  /**
   * Adds both sides as liquidity and waits for it. Returns the LP tokens that arrived, measured as the
   * change of the wallet's balance.
   */
  const addLiquidity = async (lpAddress: string, sideA: LiquiditySide, sideB: LiquiditySide): Promise<string> => {
    const lpBefore = await balanceOf(lpAddress)
    const [minA, minB] = [sideA, sideB].map(({ amount }) => applySlippage(amount, slippageBips))

    let response: TransactionResponse
    if (sideA.isNative || sideB.isNative) {
      const [erc20, erc20Min, bnb, bnbMin] = sideA.isNative ? [sideB, minB, sideA, minA] : [sideA, minA, sideB, minB]
      response = await sendWithGasMargin(
        router,
        'addLiquidityETH',
        [erc20.token.address, erc20.amount, erc20Min, bnbMin, account, deadline],
        bnb.amount,
      )
    } else {
      response = await sendWithGasMargin(router, 'addLiquidity', [
        sideA.token.address,
        sideB.token.address,
        sideA.amount,
        sideB.amount,
        minA,
        minB,
        account,
        deadline,
      ])
    }
    const describe = ({ amount, token, symbol }: LiquiditySide) => `${formatUnits(amount, token.decimals)} ${symbol}`
    addTransaction(response, { summary: `Add ${describe(sideA)} and ${describe(sideB)}` })
    await response.wait()

    const minted = (await balanceOf(lpAddress)) - lpBefore
    if (minted <= 0n) throw new Error('No LP tokens were received')
    return formatUnits(minted, LP_DECIMALS)
  }

  return { balanceOf, ensureAllowance, addLiquidity }
}
