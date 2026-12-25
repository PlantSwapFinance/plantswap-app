/**
 * PLANT burns: Transfer events of PLANT to the dead address, read from BNB Smart Chain.
 * Shared by the burnEvents-record function (one transaction, checked on-chain) and the
 * backfill script (a block range), so both store the same rows.
 */
const PLANT_ADDRESS = '0x58ba5bd8872ec18bd360a9592149daed2fc57c69'
const DEAD_ADDRESS = '0x000000000000000000000000000000000000dead'
const CHAIN_ID = 56
// keccak256('Transfer(address,address,uint256)')
const TRANSFER_TOPIC = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef'
const RPC_URL = process.env.BSC_RPC_URL || 'https://bsc-dataseed.bnbchain.org'

const padAddress = (address) => `0x${address.slice(2).padStart(64, '0')}`
// An indexed address is the last 20 bytes of its 32-byte topic.
const topicAddress = (topic) => `0x${topic.slice(-40)}`.toLowerCase()

const rpc = async (method, params) => {
  const response = await fetch(RPC_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  })
  const json = await response.json()
  if (json.error) throw new Error(`${method} failed: ${json.error.message}`)
  return json.result
}

const isBurnLog = (log) =>
  log.address.toLowerCase() === PLANT_ADDRESS &&
  log.topics[0] === TRANSFER_TOPIC &&
  topicAddress(log.topics[2]) === DEAD_ADDRESS

/** One API row (see tables.js, burnEvents) for a burn log, given its block timestamp in seconds. */
const toBurnEvent = (log, blockTimestamp, source, burnerAddress) => ({
  txHash: log.transactionHash.toLowerCase(),
  logIndex: parseInt(log.logIndex, 16),
  chainId: CHAIN_ID,
  tokenAddress: PLANT_ADDRESS,
  fromAddress: topicAddress(log.topics[1]),
  burnerAddress: burnerAddress.toLowerCase(),
  amount: BigInt(log.data).toString(),
  blockNumber: parseInt(log.blockNumber, 16),
  burnedAt: new Date(blockTimestamp * 1000).toISOString(),
  source,
})

const getBlockTimestamp = async (blockNumberHex) => {
  const block = await rpc('eth_getBlockByNumber', [blockNumberHex, false])
  return parseInt(block.timestamp, 16)
}

/**
 * The burns made by one transaction. Resolves to null while the transaction is not mined, and
 * throws when it failed, so nothing is recorded for a burn that never happened.
 */
const getBurnEventsOfTx = async (txHash, source) => {
  const receipt = await rpc('eth_getTransactionReceipt', [txHash])
  if (!receipt) return null
  if (receipt.status !== '0x1') throw new Error('Transaction failed on-chain')
  const logs = receipt.logs.filter(isBurnLog)
  if (!logs.length) return []
  const blockTimestamp = await getBlockTimestamp(receipt.blockNumber)
  return logs.map((log) => toBurnEvent(log, blockTimestamp, source, receipt.from))
}

/** The burn logs of PLANT between two block numbers (inclusive). */
const getBurnLogs = (fromBlock, toBlock) =>
  rpc('eth_getLogs', [
    {
      address: PLANT_ADDRESS,
      topics: [TRANSFER_TOPIC, null, padAddress(DEAD_ADDRESS)],
      fromBlock: `0x${fromBlock.toString(16)}`,
      toBlock: `0x${toBlock.toString(16)}`,
    },
  ])

module.exports = {
  PLANT_ADDRESS,
  DEAD_ADDRESS,
  CHAIN_ID,
  rpc,
  isBurnLog,
  toBurnEvent,
  getBlockTimestamp,
  getBurnEventsOfTx,
  getBurnLogs,
}
