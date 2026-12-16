// Burn events
//
// The PLANT burns kept in the database: recorded when the Development Fund split burns PLANT, and
// listed on the Development Fund page. Recording never breaks the split, so its errors resolve to false.

export interface BurnEventRow {
  id: string
  data: {
    txHash: string
    logIndex: number
    tokenAddress: string
    fromAddress?: string
    burnerAddress?: string
    amount: string
    blockNumber: number
    burnedAt: string
    source: string
  }
  createdAt: string
  updatedAt: string
}

/** Records the PLANT burns of a mined transaction. The server reads them from the chain. */
export const recordBurn = (txHash: string): Promise<boolean> =>
  fetch('/.netlify/functions/burnEvents-record', {
    body: JSON.stringify({ txHash }),
    method: 'POST',
  })
    .then((response) => response.ok)
    .catch(() => false)

export const readBurnEvents = (): Promise<BurnEventRow[]> =>
  fetch('/.netlify/functions/burnEvents-read-all').then((response) => {
    if (!response.ok) throw new Error(`Failed to load burn events (${response.status})`)
    return response.json()
  })
