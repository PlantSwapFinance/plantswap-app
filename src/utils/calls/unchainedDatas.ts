// Unchained Datas
//
// In dev the Netlify functions don't exist, so every fetch returns a 404 HTML page. These calls
// swallow errors and return empty defaults so the rest of the app keeps working.

import { FunctionRow, functionTable } from './netlifyFunctions'

export interface UnchainedData {
  dataType: string
  value: string
  dateAdded?: Date
  dateUpdated?: Date
}

export interface UnchainedLogData extends UnchainedData {
  dataId: string
  userId: string
}

const datas = functionTable<UnchainedData, Partial<UnchainedData>>('unchainedDatas')
const logDatas = functionTable<UnchainedLogData, Partial<UnchainedLogData>>('unchainedLogDatas')

const createUnchainedDatas = (data: UnchainedData) =>
  datas.create(data).catch((): FunctionRow<Partial<UnchainedData>> => null)

const readAllUnchainedDatas = () => datas.readAll().catch((): FunctionRow<Partial<UnchainedData>>[] => [])

const readUnchainedDatasByDataType = async (dataType: string) => {
  const rows = await datas.readBy('dataType', dataType).catch((): FunctionRow<Partial<UnchainedData>>[] => [])
  if (Array.isArray(rows) && rows.length > 0) return rows
  // Fallback: if read-by-dataType returns empty or error, try read-all and filter
  const all = await readAllUnchainedDatas()
  return Array.isArray(all) ? all.filter((item) => item?.data?.dataType === dataType) : []
}

const updateUnchainedDatas = (refId: string, data: Partial<UnchainedData>) =>
  datas.update(refId, data).catch((): FunctionRow<Partial<UnchainedData>> => null)

// Unchained Log Datas

const createUnchainedLogDatas = (data: UnchainedLogData) =>
  logDatas.create(data).catch((): FunctionRow<Partial<UnchainedLogData>> => null)

const readAllUnchainedLogDatas = () => logDatas.readAll().catch((): FunctionRow<Partial<UnchainedLogData>>[] => [])

const readUnchainedLogDatasByDataType = (dataType: string) =>
  logDatas.readBy('dataType', dataType).catch((): FunctionRow<Partial<UnchainedLogData>>[] => [])

export default {
  // Unchained Datas
  createUnchainedDatas,
  readAllUnchainedDatas,
  readUnchainedDatasByDataType,
  updateUnchainedDatas,
  // Unchained Log Datas
  createUnchainedLogDatas,
  readAllUnchainedLogDatas,
  readUnchainedLogDatasByDataType,
}
