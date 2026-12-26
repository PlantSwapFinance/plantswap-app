import { nanoid } from 'nanoid'
import unchainedDatas from 'utils/calls/unchainedDatas'
import memoizeAsync from 'utils/memoizeAsync'

const DATA_TYPE = 'plantPrice'

/**
 * The PLANT price is kept on the server, so a later visit has one to show until the farms have loaded.
 * There is one record with the last price, and a log with every price that was recorded.
 */
const readRecord = async () => {
  const [record] = await unchainedDatas.readUnchainedDatasByDataType(DATA_TYPE)
  return record?.data ? record : null
}

/** The last recorded price, or null when there is none. The components that show a price share one request. */
export const readRecordedPlantPrice = memoizeAsync(
  async (): Promise<string | null> => (await readRecord())?.data.value ?? null,
  () => DATA_TYPE,
)

let isRecorded = false

/** Records the price once per visit: many components show it, and it moves with every block. */
export const recordPlantPrice = async (price: string): Promise<void> => {
  // Zero means that the price could not be worked out
  if (isRecorded || !(Number(price) > 0)) return
  isRecorded = true

  const priceData = { dataType: DATA_TYPE, value: price, dateAdded: new Date(), dateUpdated: new Date() }
  unchainedDatas.createUnchainedLogDatas({ ...priceData, dataId: nanoid(), userId: 'test' }).catch(console.error)

  const record = await readRecord().catch(() => null)
  if (record) {
    await unchainedDatas.updateUnchainedDatas(record.id, priceData)
  } else {
    await unchainedDatas.createUnchainedDatas(priceData)
  }
}
