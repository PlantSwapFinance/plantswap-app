import { FarmConfig } from 'config/constants/types'
import fetchFarm from './fetchFarm'

// Each farm costs two multicalls; fetching every farm at once floods the public
// RPC and gets requests rejected as rate limited.
const MAX_CONCURRENT_FARMS = 4

const fetchFarms = async (farmsToFetch: FarmConfig[]) => {
  const results: PromiseSettledResult<Awaited<ReturnType<typeof fetchFarm>>>[] = []

  for (let i = 0; i < farmsToFetch.length; i += MAX_CONCURRENT_FARMS) {
    const chunk = farmsToFetch.slice(i, i + MAX_CONCURRENT_FARMS)
    // eslint-disable-next-line no-await-in-loop
    const chunkResults = await Promise.allSettled(chunk.map((farmConfig) => fetchFarm(farmConfig)))
    results.push(...chunkResults)
  }

  return results.flatMap((result, index) => {
    if (result.status === 'fulfilled') {
      return [result.value]
    }
    console.error(`Failed to fetch farm pid=${farmsToFetch[index]?.pid}`, result.reason)
    return []
  })
}

export default fetchFarms
