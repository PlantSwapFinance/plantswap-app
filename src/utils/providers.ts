import { Network } from 'ethers'
import { FailoverRpcProvider } from 'utils/failoverRpcProvider'
import getRpcUrl, { nodes } from 'utils/getRpcUrl'

const chainId = parseInt(import.meta.env.REACT_APP_CHAIN_ID ?? '56', 10)
const network = Network.from(chainId)

// Starts on a random node and falls back to the others when it fails.
// staticNetwork avoids eth_blockNumber probes on a fixed HTTP seed URL.
// batchMaxCount: 1 turns off JSON-RPC batching. Public BSC seeds reject batches
// with many eth_calls ("method eth_call in batch triggered rate limit", -32005),
// and reads are already bundled on-chain through multicall.
export const simpleRpcProvider = new FailoverRpcProvider(nodes, getRpcUrl(), network, {
  staticNetwork: network,
  batchMaxCount: 1,
})

export default null
