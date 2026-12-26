import { useMemo } from 'react'
import { Contract } from 'ethers'
import ERC20_ABI from 'config/abi/erc20.json'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import useTransactionDeadline from 'hooks/useTransactionDeadline'
import { useTransactionAdder } from 'state/transactions/hooks'
import { useUserSlippageTolerance } from 'state/user/hooks'
import { getRouterContract, getSigner } from 'utils'
import { createZapRouter } from './zapRouter'

/**
 * Opens the swap router with the connected wallet and the user's slippage and deadline, for one run of
 * transactions. `undefined` until all of them are known.
 */
const useOpenZapRouter = () => {
  const { account, chainId, library } = useActiveWeb3React()
  const deadline = useTransactionDeadline()
  const [slippageBips] = useUserSlippageTolerance()
  const addTransaction = useTransactionAdder()

  return useMemo(() => {
    if (!account || !chainId || !library || !deadline) return undefined
    return async () => {
      const signer = await getSigner(library, account)
      const router = await getRouterContract(chainId, library, account)
      const getErc20 = (address: string) => new Contract(address, ERC20_ABI, signer)
      const config = { router, getErc20, account, deadline, slippageBips, addTransaction }
      return { ...config, ...createZapRouter(config), signer }
    }
  }, [account, chainId, library, deadline, slippageBips, addTransaction])
}

export default useOpenZapRouter
