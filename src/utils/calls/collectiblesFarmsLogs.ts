import type { CollectiblesFarmActivity } from './collectiblesFarmsBags'
import { functionTable } from './netlifyFunctions'

const logs = functionTable<CollectiblesFarmActivity>('collectiblesFarmsLogs')

export default {
  createCollectiblesFarmsLogs: logs.create,
  readAllCollectiblesFarmsLogs: logs.readAll,
  readCollectiblesFarmsLog: logs.read,
  readCollectiblesFarmsLogByCfId: (cfId: number | string) => logs.readBy('cfid', cfId),
  readCollectiblesFarmsLogByAddress: (address: string) => logs.readBy('address', address),
  readCollectiblesFarmsLogByCfIdAndAddress: (cfId: number | string, address: string) =>
    logs.readBy('cfid-and-address', cfId, address),
  updateCollectiblesFarmsLogs: logs.update,
  deleteCollectiblesFarmsLogs: logs.remove,
}
