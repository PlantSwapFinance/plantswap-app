import type { Token } from '@pancakeswap/sdk'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import useTotalSupply from 'hooks/useTotalSupply'
import { useTokenBalance } from 'state/wallet/hooks'
import { getPositionShare } from './pondModel'

/**
 * The part of a pool that the wallet holds, 0 to 1, with the LP tokens it has staked, in wei, on top.
 * `undefined` until it is read, and without a wallet.
 */
const usePoolShare = (liquidityToken: Token | undefined, staked = 0n): number | undefined => {
  const { account } = useActiveWeb3React()
  const held = useTokenBalance(account ?? undefined, liquidityToken)?.quotient
  const supply = useTotalSupply(liquidityToken)
  return getPositionShare(held, staked, supply?.quotient)
}

export default usePoolShare
