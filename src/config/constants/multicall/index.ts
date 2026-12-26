import { ChainId } from '@pancakeswap/sdk'
import type { SupportedChainId } from '..'
import MULTICALL_ABI from './abi.json'

const MULTICALL_NETWORKS: { [chainId in SupportedChainId]: string } = {
  [ChainId.BSC]: '0x1Ee38d535d541c55C9dae27B12edf090C608E6Fb',
  [ChainId.BSC_TESTNET]: '0x301907b5835a2d723Fe3e9E8C5Bc5375d5c1236A',
}

export { MULTICALL_ABI, MULTICALL_NETWORKS }
