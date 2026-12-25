import type { Token } from '@pancakeswap/sdk'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import { useTokenContract } from 'hooks/useContract'
import useTotalSupply from 'hooks/useTotalSupply'
import { useSingleCallResult } from 'state/multicall/hooks'
import { getPositionShare } from './pondModel'

/**
 * The part of a pool that the wallet holds, 0 to 1, with the LP tokens it has staked, in wei, on top.
 * `undefined` until it is read, and without a wallet.
 */
const usePoolShare = (liquidityToken: Token | undefined, staked = 0n): number | undefined => {
  const { account } = useActiveWeb3React()
  const contract = useTokenContract(liquidityToken?.address, false)
  // Not useTokenBalance: it gives `undefined` for a balance of zero, as it does while it loads.
  const held: bigint | undefined = useSingleCallResult(contract, 'balanceOf', [account]).result?.[0]
  const supply = useTotalSupply(liquidityToken)
  return getPositionShare(held, staked, supply?.quotient)
}

export default usePoolShare
