import { useCallback } from 'react'
import { Contract, TransactionResponse, formatUnits } from 'ethers'
import type { Currency, CurrencyAmount, Token, Trade, TradeType } from '@pancakeswap/sdk'
import { abi as IUniswapV2PairABI } from '@uniswap/v2-core/build/IUniswapV2Pair.json'
import { calculateGasMargin } from 'utils'
import { ZapTarget } from './useZapTarget'
import useOpenZapRouter from './useOpenZapRouter'
import { applySlippage } from './zapRouter'

export type ZapStepId = 'approve-input' | 'swap-a' | 'swap-b' | 'approve-a' | 'approve-b' | 'add-liquidity' | 'stake'

export interface ZapStep {
  id: ZapStepId
  label: string
}

export interface ZapPlan {
  input: Currency
  amountIn: CurrencyAmount<Currency>
  /** Raw input amount routed to each side; the side equal to the input keeps its half as is. */
  halfA: bigint
  halfB: bigint
  /** `null` when the input already is (or wraps to) that side's token. */
  tradeA: Trade<Currency, Currency, TradeType> | null
  tradeB: Trade<Currency, Currency, TradeType> | null
}

/** Whether the input currency is (or wraps to) the given pair token. */
export const isSameToken = (currency: Currency | undefined, token: Token): boolean =>
  Boolean(currency && (currency.isNative ? currency.wrapped.equals(token) : (currency as Token).equals(token)))

/** The transactions a zap will send, in order, so the modal can list them before the user confirms. */
export const getZapSteps = (plan: Pick<ZapPlan, 'input'>, target: ZapTarget, lpSymbol: string): ZapStep[] => {
  const { input } = plan
  const { tokenA, tokenB } = target
  const aIsInput = isSameToken(input, tokenA)
  const bIsInput = isSameToken(input, tokenB)
  const steps: ZapStep[] = []
  if (!input.isNative) steps.push({ id: 'approve-input', label: `Approve ${input.symbol}` })
  if (!aIsInput) steps.push({ id: 'swap-a', label: `Swap ${input.symbol} for ${tokenA.symbol}` })
  if (!bIsInput) steps.push({ id: 'swap-b', label: `Swap ${input.symbol} for ${tokenB.symbol}` })
  // A side that is the input was approved (or is native BNB) already.
  if (!aIsInput) steps.push({ id: 'approve-a', label: `Approve ${tokenA.symbol}` })
  if (!bIsInput) steps.push({ id: 'approve-b', label: `Approve ${tokenB.symbol}` })
  steps.push({ id: 'add-liquidity', label: `Add ${tokenA.symbol}-${tokenB.symbol} liquidity` })
  steps.push({ id: 'stake', label: `Stake ${lpSymbol}` })
  return steps
}

/**
 * Sizes a deposit to the pair's ratio: all of one side, and what matches it of the other. Uniswap V2
 * routers would take the same amounts, and would leave the rest in the wallet.
 */
export const matchReserves = (
  [heldA, heldB]: [bigint, bigint],
  [reserveA, reserveB]: [bigint, bigint],
): [bigint, bigint] => {
  if (reserveA <= 0n || reserveB <= 0n) return [heldA, heldB]
  const optimalB = (heldA * reserveB) / reserveA
  return optimalB <= heldB ? [heldA, optimalB] : [(heldB * reserveA) / reserveB, heldB]
}

/**
 * Converts any token (or BNB) into the pool's LP token and stakes it:
 * approve the input, swap half of it into each side of the pair, add liquidity with what the swaps
 * returned, then hand the minted LP amount to `onStake`. Each transaction is awaited before the next
 * is sent; any leftover dust from the pair ratio stays in the wallet.
 */
const useZapIntoLp = (target: ZapTarget | undefined, onStake: (amount: string) => Promise<void> | void) => {
  const openRouter = useOpenZapRouter()

  return useCallback(
    async (plan: ZapPlan, onStepStart: (step: ZapStepId) => void): Promise<string> => {
      if (!target || !openRouter) throw new Error('Connect your wallet to convert tokens')
      const { input, amountIn, halfA, halfB, tradeA, tradeB } = plan
      const { tokenA, tokenB, lpAddress } = target
      const {
        router,
        signer,
        account,
        deadline,
        slippageBips,
        addTransaction,
        balanceOf,
        ensureAllowance,
        addLiquidity,
      } = await openRouter()

      const swap = async (step: ZapStepId, trade: Trade<Currency, Currency, TradeType>, amount: bigint) => {
        onStepStart(step)
        // Re-quote on chain right before sending: an earlier swap in this zap may have moved the route's price.
        const path = trade.route.path.map((token) => token.address)
        const amounts: bigint[] = await router.getAmountsOut(amount, path)
        const amountOutMin = applySlippage(amounts[amounts.length - 1], slippageBips)
        const value = input.isNative ? amount : undefined
        const [plain, feeOnTransfer, args] = input.isNative
          ? [
              'swapExactETHForTokens',
              'swapExactETHForTokensSupportingFeeOnTransferTokens',
              [amountOutMin, path, account, deadline],
            ]
          : [
              'swapExactTokensForTokens',
              'swapExactTokensForTokensSupportingFeeOnTransferTokens',
              [amount, amountOutMin, path, account, deadline],
            ]
        // Use the plain swap when it estimates, else the fee-on-transfer variant for taxed tokens.
        const options = value ? { value } : {}
        let method = plain
        let gasEstimate: bigint
        try {
          gasEstimate = await router[plain].estimateGas(...args, options)
        } catch {
          method = feeOnTransfer
          gasEstimate = await router[feeOnTransfer].estimateGas(...args, options)
        }
        const response: TransactionResponse = await router[method](...args, {
          ...options,
          gasLimit: calculateGasMargin(gasEstimate),
        })
        addTransaction(response, {
          summary: `Swap ${formatUnits(amount, input.decimals)} ${input.symbol} for ${trade.outputAmount.currency.symbol}`,
        })
        await response.wait()
      }

      const aIsInput = isSameToken(input, tokenA)
      const bIsInput = isSameToken(input, tokenB)

      if (!input.isNative) {
        onStepStart('approve-input')
        await ensureAllowance(input as Token, amountIn.quotient)
      }

      // Balance deltas measure what the swaps really returned (taxed tokens, slippage).
      const [beforeA, beforeB] = await Promise.all([
        aIsInput ? Promise.resolve(0n) : balanceOf(tokenA.address),
        bIsInput ? Promise.resolve(0n) : balanceOf(tokenB.address),
      ])
      if (!aIsInput) {
        if (!tradeA) throw new Error(`No route to swap ${input.symbol} for ${tokenA.symbol}`)
        await swap('swap-a', tradeA, halfA)
      }
      if (!bIsInput) {
        if (!tradeB) throw new Error(`No route to swap ${input.symbol} for ${tokenB.symbol}`)
        await swap('swap-b', tradeB, halfB)
      }
      const [afterA, afterB] = await Promise.all([
        aIsInput ? Promise.resolve(0n) : balanceOf(tokenA.address),
        bIsInput ? Promise.resolve(0n) : balanceOf(tokenB.address),
      ])
      const heldA = aIsInput ? halfA : afterA - beforeA
      const heldB = bIsInput ? halfB : afterB - beforeB
      if (heldA <= 0n || heldB <= 0n) throw new Error('The swaps returned nothing to add as liquidity')

      // Size the deposit to the pair's current ratio, which the swaps above have just moved.
      const pair = new Contract(lpAddress, IUniswapV2PairABI, signer)
      const [[reserve0, reserve1], token0]: [[bigint, bigint], string] = await Promise.all([
        pair.getReserves(),
        pair.token0(),
      ])
      const aIsToken0 = token0.toLowerCase() === tokenA.address.toLowerCase()
      const [amountA, amountB] = matchReserves([heldA, heldB], aIsToken0 ? [reserve0, reserve1] : [reserve1, reserve0])

      // A side that is the input was approved in the first step (or is native BNB).
      if (!aIsInput) {
        onStepStart('approve-a')
        await ensureAllowance(tokenA, amountA)
      }
      if (!bIsInput) {
        onStepStart('approve-b')
        await ensureAllowance(tokenB, amountB)
      }

      onStepStart('add-liquidity')
      // With BNB in, the WBNB side stays native.
      const lpAmount = await addLiquidity(
        lpAddress,
        { token: tokenA, amount: amountA, isNative: input.isNative && aIsInput, symbol: tokenA.symbol },
        { token: tokenB, amount: amountB, isNative: input.isNative && bIsInput, symbol: tokenB.symbol },
      )

      onStepStart('stake')
      await onStake(lpAmount)
      return lpAmount
    },
    [target, openRouter, onStake],
  )
}

export default useZapIntoLp
