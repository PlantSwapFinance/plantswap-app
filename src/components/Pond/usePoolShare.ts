import type { Pair } from '@pancakeswap/sdk'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import useTotalSupply from 'hooks/useTotalSupply'
import { useTokenBalance } from 'state/wallet/hooks'

/** The part of a pool the wallet holds, 0 to 1. `undefined` until it is read, and without a wallet. */
const usePoolShare = (pair: Pair | null | undefined): number | undefined => {
  const { account } = useActiveWeb3React()
  const balance = useTokenBalance(account ?? undefined, pair?.liquidityToken)
  const supply = useTotalSupply(pair?.liquidityToken)
  // The balance can be newer than the supply for a moment.
  return balance && supply && supply.quotient >= balance.quotient
    ? Number(balance.quotient) / Number(supply.quotient)
    : undefined
}

export default usePoolShare
