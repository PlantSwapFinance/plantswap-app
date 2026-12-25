import sample from 'lodash/sample'

// Public BSC HTTP endpoints that allow browser CORS.
const DEFAULT_BSC_NODES = [
  'https://bsc-dataseed.bnbchain.org',
  'https://bsc-dataseed1.defibit.io',
  'https://bsc-dataseed1.ninicoin.io',
]

/** Drop hosts known to fail in the browser (CORS, DNS, rate limits, or network filters). */
const isBrowserSafeRpc = (url: string): boolean => {
  if (/nodeflare\.app/i.test(url)) return false
  if (/llamarpc\.com/i.test(url)) return false
  // Blocked by the security filter of some ISPs (seen on Charter/Spectrum); bnbchain.org is the same service.
  if (/\/\/bsc-dataseed\.binance\.org/i.test(url)) return false
  return true
}

const envNodes = [
  import.meta.env.REACT_APP_NODE_1,
  import.meta.env.REACT_APP_NODE_2,
  import.meta.env.REACT_APP_NODE_3,
].filter((url): url is string => Boolean(url) && isBrowserSafeRpc(url))

/**
 * Prefer public BNB Chain seeds first — Netlify/env overrides have shipped broken
 * hosts (e.g. llamarpc) that also get pushed into MetaMask via wallet_addEthereumChain.
 */
export const nodes = [...DEFAULT_BSC_NODES, ...envNodes].filter((url, index, all) => all.indexOf(url) === index)

const getNodeUrl = () => {
  return sample(nodes) || DEFAULT_BSC_NODES[0]
}

export default getNodeUrl
