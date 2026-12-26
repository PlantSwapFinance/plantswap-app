import { useEffect } from 'react'
import { simpleRpcProvider } from 'utils/providers'
import useRefresh from 'hooks/useRefresh'
import { fetchPoolsPublicData, fetchPoolsStakingLimits, fetchPoolsUserData, usePoolsStore } from './store'
import { Pool } from '../types'
import { transformPool } from '../staking/helpers'

export const useFetchPublicPoolsData = () => {
  const { slowRefresh } = useRefresh()

  useEffect(() => {
    const fetchData = async () => {
      const blockNumber = await simpleRpcProvider.getBlockNumber()
      await fetchPoolsPublicData(blockNumber)
    }
    fetchData().catch(console.error)
    fetchPoolsStakingLimits().catch(console.error)
  }, [slowRefresh])
}

/** Whether the stakes in the store are those of `account`, and not of the wallet connected before it. */
export const usePoolsUserDataLoaded = (account: string | undefined): boolean =>
  usePoolsStore((state) => state.userDataLoaded && Boolean(account) && state.userDataAccount === account)

export const usePools = (account): { pools: Pool[]; userDataLoaded: boolean } => {
  const { fastRefresh } = useRefresh()
  useEffect(() => {
    if (account) {
      fetchPoolsUserData(account).catch(console.error)
    }
  }, [account, fastRefresh])

  const pools = usePoolsStore((state) => state.data)
  const userDataLoaded = usePoolsUserDataLoaded(account)
  return {
    pools: pools.map((pool) => transformPool(userDataLoaded ? pool : { ...pool, userData: undefined })),
    userDataLoaded,
  }
}
