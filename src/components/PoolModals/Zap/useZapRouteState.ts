import { useEffect, useState } from 'react'
import { Contract } from 'ethers'
import { ROUTER_ADDRESS } from 'config/constants'
import { simpleRpcProvider } from 'utils/providers'
import { ZapTarget } from './useZapTarget'

const FACTORY_ABI = ['function getPair(address tokenA, address tokenB) view returns (address pair)']

export enum ZapRouteState {
  LOADING,
  VALID,
  INVALID,
}

/**
 * Checks that the swap router's factory pair for the two tokens is the pool's LP token, so liquidity
 * added through the router mints the token the pool stakes.
 */
const useZapRouteState = (target?: ZapTarget): ZapRouteState => {
  const [state, setState] = useState(ZapRouteState.LOADING)

  useEffect(() => {
    if (!target) {
      setState(ZapRouteState.INVALID)
      return undefined
    }
    let cancelled = false
    setState(ZapRouteState.LOADING)
    const check = async () => {
      try {
        const router = new Contract(ROUTER_ADDRESS, ['function factory() view returns (address)'], simpleRpcProvider)
        const factoryAddress: string = await router.factory()
        const factory = new Contract(factoryAddress, FACTORY_ABI, simpleRpcProvider)
        const pairAddress: string = await factory.getPair(target.tokenA.address, target.tokenB.address)
        if (!cancelled) {
          setState(
            pairAddress.toLowerCase() === target.lpAddress.toLowerCase() ? ZapRouteState.VALID : ZapRouteState.INVALID,
          )
        }
      } catch (error) {
        console.error('Failed to check the zap route', error)
        if (!cancelled) setState(ZapRouteState.INVALID)
      }
    }
    void check()
    return () => {
      cancelled = true
    }
  }, [target])

  return state
}

export default useZapRouteState
