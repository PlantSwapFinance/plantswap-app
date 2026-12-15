import { JsonRpcProvider, Network } from 'ethers'
import getRpcUrl from 'utils/getRpcUrl'

const RPC_URL = getRpcUrl()
const chainId = parseInt(import.meta.env.REACT_APP_CHAIN_ID ?? '56', 10)
const network = Network.from(chainId)

// staticNetwork avoids eth_blockNumber probes on a fixed HTTP seed URL.
// batchMaxCount: 1 turns off JSON-RPC batching. Public BSC seeds reject batches
// with many eth_calls ("method eth_call in batch triggered rate limit", -32005),
// and reads are already bundled on-chain through multicall.
export const simpleRpcProvider = new JsonRpcProvider(RPC_URL, network, { staticNetwork: network, batchMaxCount: 1 })

export default null
