/**
 * Backfills the burn_events table with every PLANT burn (Transfer to the dead address) from
 * FROM_BLOCK up to TO_BLOCK, read from BNB Smart Chain. Safe to re-run: rows are upserted.
 *
 *   DATABASE_URL=... FROM_BLOCK=<PLANT deployment block> node scripts/backfill-burn-events.js
 *
 * Optional: TO_BLOCK (default: the chain head), CHUNK (blocks per eth_getLogs call, default 5000),
 * BSC_RPC_URL (default: the public BSC dataseed). Requires the burn_events migrations to be applied first.
 */
const { repo } = require('../functions/db/repo')
const { rpc, getBurnLogs, getBlockTimestamp, toBurnEvent } = require('../functions/utils/burnLogs')

const burnEvents = repo('burnEvents')

const parseBlock = (value, name) => {
  const block = Number(value)
  if (!Number.isInteger(block) || block < 0) throw new Error(`${name} must be a block number`)
  return block
}

const main = async () => {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required')
  if (!process.env.FROM_BLOCK) throw new Error('FROM_BLOCK is required: the block PLANT was deployed in')

  const fromBlock = parseBlock(process.env.FROM_BLOCK, 'FROM_BLOCK')
  const head = parseInt(await rpc('eth_blockNumber', []), 16)
  const toBlock = process.env.TO_BLOCK ? parseBlock(process.env.TO_BLOCK, 'TO_BLOCK') : head
  const chunk = parseBlock(process.env.CHUNK || 5000, 'CHUNK')

  const timestamps = new Map()
  let found = 0
  let saved = 0

  for (let start = fromBlock; start <= toBlock; start += chunk) {
    const end = Math.min(start + chunk - 1, toBlock)
    const logs = await getBurnLogs(start, end)
    const senders = new Map()
    for (const log of logs) {
      const block = parseInt(log.blockNumber, 16)
      if (!timestamps.has(block)) timestamps.set(block, await getBlockTimestamp(log.blockNumber))
      const hash = log.transactionHash
      if (!senders.has(hash)) {
        const transaction = await rpc('eth_getTransactionByHash', [hash])
        if (!transaction) throw new Error(`Transaction unavailable: ${hash}`)
        senders.set(hash, transaction.from)
      }
      await burnEvents.create(toBurnEvent(log, timestamps.get(block), 'chain', senders.get(hash)))
      saved += 1
    }
    found += logs.length
    console.log(`blocks ${start}-${end}: ${logs.length} burns`)
  }

  console.log(`Done: ${found} burns found, ${saved} rows saved (blocks ${fromBlock}-${toBlock}).`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
