import { Pair, Percent } from '@pancakeswap/sdk'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import useTotalSupply from 'hooks/useTotalSupply'
import { useTokenBalance } from 'state/wallet/hooks'

/** What the connected wallet holds of a pool: its LP tokens, their share of the pool, and what they are worth. */
const usePoolPosition = (pair: Pair) => {
  const { account } = useActiveWeb3React()
  const balance = useTokenBalance(account ?? undefined, pair.liquidityToken)
  const totalSupply = useTotalSupply(pair.liquidityToken)

  // The balance can update sooner than the total supply. Until both match, and in an empty pool,
  // there is no share to show.
  if (!balance || !totalSupply || totalSupply.quotient === 0n || totalSupply.quotient < balance.quotient) {
    return { balance, share: undefined, deposited: [undefined, undefined] as const }
  }
  return {
    balance,
    share: new Percent(balance.quotient, totalSupply.quotient),
    deposited: [
      pair.getLiquidityValue(pair.token0, totalSupply, balance, false),
      pair.getLiquidityValue(pair.token1, totalSupply, balance, false),
    ] as const,
  }
}

export default usePoolPosition
