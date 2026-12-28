import { useState } from 'react'
import { Contract } from 'ethers'
import type { JsonRpcSigner } from 'ethers'
import { abi as IUniswapV2Router02ABI } from '@uniswap/v2-periphery/build/IUniswapV2Router02.json'
import { useTranslation } from 'contexts/Localization'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import useToast from 'hooks/useToast'
import { useTransactionAdder } from 'state/transactions/hooks'
import { useUserSlippageTolerance } from 'state/user/hooks'
import { DEFAULT_GAS_LIMIT } from 'config'
import { DEFAULT_DEADLINE_FROM_NOW, ROUTER_ADDRESS } from 'config/constants'
import {
  BURN_ADDRESS,
  BURN_WALLET,
  DEVELOPMENT_FUND_WALLET,
  OPERATING_MAIN_WALLET,
  TREE_PLANTING_WALLET,
} from 'config/constants/fundWallets'
import { getSigner } from 'utils'
import { recordBurn } from 'utils/calls/burnEvents'
import { callWithEstimateGas } from 'utils/calls/estimateGas'
import { submitAndWait } from 'utils/calls/farms'
import { getBep20Contract } from 'utils/contractHelpers'
import { applySlippage } from 'utils/fundSplit'
import { formatAmount } from './format'
import { isPlant, quotePlant } from './routerQuotes'
import { getSplit } from './tokenRows'
import type { TokenBalance } from './useWalletTokenBalances'
import translateMessage from 'utils/translateMessage'

// 'toBurnWallet': the split's burn share, sent to the burn wallet, which burns it from there.
// 'burn': PLANT sent straight to the dead address, from the burn wallet.
// 'buyAndBurn': swapped for PLANT on the router, with the PLANT sent straight to the dead address.
// 'buyPlant': swapped for PLANT on the router, with the PLANT sent back to the Development Fund to be split.
// 'toTreasury': the split's treasury share, sent to the main operating expenses wallet.
type Step = {
  kind: 'toBurnWallet' | 'trees' | 'toTreasury' | 'burn' | 'buyAndBurn' | 'buyPlant'
  amount: bigint
}

/** Where a step that is a plain transfer sends the token, and how the transaction list names it. */
const getTransfer = (kind: Exclude<Step['kind'], 'buyAndBurn' | 'buyPlant'>, amount: string) =>
  ({
    toBurnWallet: { to: BURN_WALLET, summary: `Send ${amount} to the burn wallet` },
    trees: { to: TREE_PLANTING_WALLET, summary: `Send ${amount} to plant trees` },
    toTreasury: { to: OPERATING_MAIN_WALLET, summary: `Send ${amount} to the treasury` },
    burn: { to: BURN_ADDRESS, summary: `Burn ${amount}` },
  })[kind]

/** Sends a fund wallet's tokens from the connected wallet, one step at a time. `onSettled` runs after the last one. */
const useFundTransfers = (onSettled: () => void) => {
  const { t } = useTranslation()
  const { account, library } = useActiveWeb3React()
  const { toastSuccess, toastError } = useToast()
  const addTransaction = useTransactionAdder()
  const [slippageBips] = useUserSlippageTolerance()
  // Transfers still to send per token of the Development Fund. A split computes its amounts from one balance up
  // front, so when a later transfer fails it resumes with the same amounts instead of re-splitting what is left.
  // Only splits are kept: a failed burn or swap, from this wallet or another, must never be resumed as one.
  const [pendingSplits, setPendingSplits] = useState<Record<string, Step[]>>({})
  const [busyToken, setBusyToken] = useState<string | null>(null)

  /**
   * Swaps `amountIn` of the token for PLANT, sent to `recipient`: the burn address, or the Development
   * Fund itself so the PLANT bought gets split. Approves the router first if needed.
   */
  const buyPlant = async (
    token: TokenBalance,
    amountIn: bigint,
    signer: JsonRpcSigner,
    contract: Contract,
    recipient: typeof BURN_ADDRESS | typeof DEVELOPMENT_FUND_WALLET,
  ) => {
    const burns = recipient === BURN_ADDRESS
    const quote = await quotePlant(token, amountIn)
    if (!quote) throw new Error(`No route from ${token.symbol} to PLANT`)
    const router = new Contract(ROUTER_ADDRESS, IUniswapV2Router02ABI, signer)
    const amountOutMin = applySlippage(quote.amountOut, slippageBips)
    const deadline = Math.floor(Date.now() / 1000) + DEFAULT_DEADLINE_FROM_NOW
    const amount = `${formatAmount(amountIn, token.decimals)} ${token.symbol}`
    const summary = `${burns ? 'Buy and burn' : 'Buy'} ${formatAmount(quote.amountOut, 18)} PLANT with ${amount}`
    const allowance = BigInt((await contract.allowance(account, ROUTER_ADDRESS)).toString())
    if (allowance < amountIn) {
      await submitAndWait(
        callWithEstimateGas(contract, 'approve', [ROUTER_ADDRESS, amountIn], { fallbackGasLimit: DEFAULT_GAS_LIMIT }),
        (tx) =>
          addTransaction(tx, {
            summary: `Approve ${amount}`,
            approval: { tokenAddress: token.address, spender: ROUTER_ADDRESS },
          }),
      )
    }
    const hash = await submitAndWait(
      callWithEstimateGas(router, 'swapExactTokensForTokensSupportingFeeOnTransferTokens', [
        amountIn,
        amountOutMin,
        quote.path,
        recipient,
        deadline,
      ]),
      (tx) => addTransaction(tx, { summary }),
    )
    if (burns) await recordBurn(hash)
    toastSuccess(burns ? t('PLANT burned') : t('PLANT bought'), translateMessage(t, summary))
  }

  const sendStep = async (token: TokenBalance, { kind, amount }: Step, signer: JsonRpcSigner, contract: Contract) => {
    if (kind === 'buyAndBurn') return buyPlant(token, amount, signer, contract, BURN_ADDRESS)
    if (kind === 'buyPlant') return buyPlant(token, amount, signer, contract, DEVELOPMENT_FUND_WALLET)
    const { to, summary } = getTransfer(kind, `${formatAmount(amount, token.decimals)} ${token.symbol}`)
    const hash = await submitAndWait(
      callWithEstimateGas(contract, 'transfer', [to, amount], { fallbackGasLimit: DEFAULT_GAS_LIMIT }),
      (tx) => addTransaction(tx, { summary }),
    )
    if (kind === 'burn') await recordBurn(hash)
    return toastSuccess(t('Transfer confirmed'), translateMessage(t, summary))
  }

  /** Sends the steps in order and stops at the first that fails. `onRemaining` gets the ones left after each. */
  const sendSteps = async (token: TokenBalance, steps: Step[], onRemaining?: (steps: Step[]) => void) => {
    setBusyToken(token.address)
    try {
      const signer = await getSigner(library, account)
      const contract = getBep20Contract(token.address, signer)
      for (let i = 0; i < steps.length; i++) {
        await sendStep(token, steps[i], signer, contract)
        onRemaining?.(steps.slice(i + 1))
      }
    } catch (e) {
      console.error(e)
      toastError(
        t('Transfer failed'),
        t('Nothing else was sent for %symbol%. Retry to send the remaining part.', { symbol: token.symbol }),
      )
    } finally {
      setBusyToken(null)
      onSettled()
    }
  }

  const hasPendingSplit = (token: TokenBalance) => pendingSplits[token.address]?.length > 0

  /** Splits the token's balance between the burn, tree planting and treasury wallets, or sends what is left to. */
  const split = async (token: TokenBalance) => {
    const { burn, trees, treasury } = getSplit(token)
    const steps: Step[] = hasPendingSplit(token)
      ? pendingSplits[token.address]
      : [
          { kind: 'toBurnWallet' as const, amount: burn },
          { kind: 'trees' as const, amount: trees },
          { kind: 'toTreasury' as const, amount: treasury },
        ].filter((step) => step.amount > 0n)
    if (steps.length === 0) return
    const keep = (remaining: Step[]) => setPendingSplits((prev) => ({ ...prev, [token.address]: remaining }))
    keep(steps)
    await sendSteps(token, steps, keep)
  }

  return {
    busyToken,
    hasPendingSplit,
    split,
    /** Swaps the token's balance for PLANT that comes back to the Development Fund. */
    buy: (token: TokenBalance) => sendSteps(token, [{ kind: 'buyPlant', amount: token.balance }]),
    /** Burns the token's balance, swapped for PLANT first when it is another token. */
    burn: (token: TokenBalance) =>
      sendSteps(token, [{ kind: isPlant(token) ? 'burn' : 'buyAndBurn', amount: token.balance }]),
  }
}

export default useFundTransfers
