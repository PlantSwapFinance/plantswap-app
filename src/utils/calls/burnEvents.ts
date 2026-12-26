// Burn events
//
// The PLANT burns kept in the database: recorded when the Development Fund split burns PLANT, and
// listed on the Development Fund page. Recording never breaks the split, so its errors resolve to false.

import { callFunction, FunctionRow, getJson, postInit } from './netlifyFunctions'

export type BurnEventRow = Required<
  FunctionRow<{
    txHash: string
    logIndex: number
    tokenAddress: string
    fromAddress?: string
    burnerAddress?: string
    amount: string
    blockNumber: number
    burnedAt: string
    source: string
  }>
>

/** Records the PLANT burns of a mined transaction. The server reads them from the chain. */
export const recordBurn = (txHash: string): Promise<boolean> =>
  callFunction('burnEvents-record', postInit({ txHash }))
    .then(() => true)
    .catch(() => false)

export const readBurnEvents = () => getJson<BurnEventRow[]>('burnEvents-read-all')
