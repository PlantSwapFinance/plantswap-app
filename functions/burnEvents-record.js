const { repo } = require('./db/repo')
const { getBurnEventsOfTx } = require('./utils/burnLogs')

const burnEvents = repo('burnEvents')
const TX_HASH_RE = /^0x[0-9a-fA-F]{64}$/

const json = (statusCode, body) => ({ statusCode, body: JSON.stringify(body) })

/**
 * POST { txHash }: records the PLANT burns of a transaction the Development Fund split sent.
 * The burns are read from the chain, not taken from the request, so only real burns get logged.
 * Re-recording the same transaction updates its rows instead of duplicating them.
 */
exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' })

  let payload
  try {
    payload = JSON.parse(event.body || '{}')
  } catch (error) {
    return json(400, { error: 'Invalid JSON' })
  }

  const txHash = typeof payload?.txHash === 'string' ? payload.txHash.trim() : ''
  if (!TX_HASH_RE.test(txHash)) return json(400, { error: 'A transaction hash is required' })

  try {
    const burns = await getBurnEventsOfTx(txHash.toLowerCase(), 'split')
    if (burns === null) return json(404, { error: 'Transaction not mined yet' })
    const recorded = []
    for (const burn of burns) recorded.push(await burnEvents.create(burn))
    return json(200, { recorded: recorded.length, burnEvents: recorded })
  } catch (error) {
    console.log('burnEvents-record', error)
    return json(502, { error: error.message })
  }
}
