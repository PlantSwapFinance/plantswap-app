import { useEffect } from 'react'
import useRefresh from 'hooks/useRefresh'
import { fetchCollectiblesFarmsPublicData, fetchCollectiblesFarmsUserData, useCollectiblesFarmsStore } from './store'
import { CollectiblesFarm } from '../types'

export const useFetchPubliCollectiblesFarmsData = () => {
  const { slowRefresh } = useRefresh()

  useEffect(() => {
    fetchCollectiblesFarmsPublicData()
  }, [slowRefresh])
}

/** Whether the stakes in the store are those of `account`, and not of the wallet connected before it. */
export const useCollectiblesFarmsUserDataLoaded = (account: string | undefined): boolean =>
  useCollectiblesFarmsStore((state) => state.userDataLoaded && Boolean(account) && state.userDataAccount === account)

export const useCollectiblesFarms = (account): { collectiblesFarms: CollectiblesFarm[]; userDataLoaded: boolean } => {
  const { fastRefresh } = useRefresh()
  useEffect(() => {
    if (account) {
      fetchCollectiblesFarmsUserData(account).catch(console.error)
    }
  }, [account, fastRefresh])

  const collectiblesFarms = useCollectiblesFarmsStore((state) => state.data)
  const userDataLoaded = useCollectiblesFarmsUserDataLoaded(account)
  return {
    collectiblesFarms: userDataLoaded
      ? collectiblesFarms
      : collectiblesFarms.map((farm) => ({ ...farm, userData: undefined })),
    userDataLoaded,
  }
}
