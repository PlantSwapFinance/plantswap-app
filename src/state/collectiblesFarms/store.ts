import { create } from 'zustand'
import { devtools } from 'zustand/middleware'
import collectiblesFarmsConfig from 'config/constants/collectiblesFarms'
import { CollectiblesFarmsState } from 'state/types'
import { fetchCollectiblesFarmTotalStaked } from './fetchCollectiblesFarms'
import {
  fetchCollectiblesFarmsRewardTokenAllowance,
  fetchCollectiblesFarmsIsApprovedForAll,
  fetchUserCollectiblesBalance,
  fetchUserCollectiblesUses,
  fetchUserBalances,
  fetchUserRewardsHarvested,
  fetchUserExtraRewardsHarvested,
  fetchUserPendingRewards,
} from './fetchCollectiblesFarmsUser'

export const initialState: CollectiblesFarmsState = {
  data: [...collectiblesFarmsConfig],
  userDataLoaded: false,
}

export const useCollectiblesFarmsStore = create<CollectiblesFarmsState>()(
  devtools(() => initialState, { name: 'collectiblesFarms' }),
)

export const setCollectiblesFarmsPublicData = (payload: any[]): void => {
  useCollectiblesFarmsStore.setState(
    (state) => ({
      data: state.data.map((cf) => {
        const liveData = payload.find((entry) => entry.cfId === cf.cfId)
        return liveData ? { ...cf, ...liveData } : cf
      }),
    }),
    false,
    'collectiblesFarms/setCollectiblesFarmsPublicData',
  )
}

export const setCollectiblesFarmsUserData = (payload: any[], account: string): void => {
  useCollectiblesFarmsStore.setState(
    (state) => ({
      data: state.data.map((cf) => {
        const userData = payload.find((entry) => entry.cfId === cf.cfId)
        return userData ? { ...cf, userData } : cf
      }),
      userDataLoaded: true,
      userDataAccount: account,
    }),
    false,
    'collectiblesFarms/setCollectiblesFarmsUserData',
  )
}

/** The config has numbers; an id read from a URL or a key of the fetched balances is a string. */
type CollectiblesFarmId = number | string

export const updateCollectiblesFarmsUserData = (payload: {
  cfId: CollectiblesFarmId
  field: string
  value: unknown
  account: string
}): void => {
  useCollectiblesFarmsStore.setState(
    (state) => {
      const { field, value, cfId, account } = payload
      // The wallet changed meanwhile: the value is not the one of the wallet on screen.
      if (state.userDataAccount !== account) return state
      const index = state.data.findIndex((cf) => String(cf.cfId) === String(cfId))
      if (index < 0) return state
      const updated = [...state.data]
      updated[index] = {
        ...updated[index],
        userData: { ...updated[index].userData, [field]: value },
      }
      return { data: updated }
    },
    false,
    'collectiblesFarms/updateCollectiblesFarmsUserData',
  )
}

export const fetchCollectiblesFarmsPublicData = async (): Promise<void> => {
  try {
    const totalStakeds = await fetchCollectiblesFarmTotalStaked()
    const liveData = collectiblesFarmsConfig.map((cf) => {
      const totalStaked = totalStakeds.find((entry) => entry.cfId === cf.cfId)
      return { ...totalStaked, isFinished: cf.isFinished }
    })
    setCollectiblesFarmsPublicData(liveData)
  } catch (error) {
    console.error('Failed to fetch collectibles farms public data', error)
  }
}

/** The wallet whose collectibles farms were last asked for. */
let requestedAccount: string | undefined

export const fetchCollectiblesFarmsUserData = async (account: string): Promise<void> => {
  requestedAccount = account
  const allowancesRewardTokens = await fetchCollectiblesFarmsRewardTokenAllowance(account)
  const isApprovedForAlls = await fetchCollectiblesFarmsIsApprovedForAll(account)
  const collectiblesBalances = await fetchUserCollectiblesBalance(account)
  const collectiblesUses = await fetchUserCollectiblesUses(account)
  const nftBalances = await fetchUserBalances(account)
  const rewardsHarvestedss = await fetchUserRewardsHarvested(account)
  const extraRewardsHarvesteds = await fetchUserExtraRewardsHarvested(account)
  const pendingRewards = await fetchUserPendingRewards(account)

  const userData = collectiblesFarmsConfig.map((cf) => ({
    cfId: cf.cfId,
    allowancesRewardToken: allowancesRewardTokens[cf.cfId],
    isApprovedForAll: isApprovedForAlls[cf.cfId],
    collectiblesBalance: collectiblesBalances[cf.cfId],
    collectiblesUse: collectiblesUses[cf.cfId],
    nftBalance: nftBalances[cf.cfId],
    rewardsHarvested: rewardsHarvestedss[cf.cfId],
    extraRewardsHarvested: extraRewardsHarvesteds[cf.cfId],
    pendingReward: pendingRewards[cf.cfId],
  }))
  // The wallet changed meanwhile: these are not the stakes of the one on screen.
  if (requestedAccount !== account) return
  setCollectiblesFarmsUserData(userData, account)
}

/** After a transaction of `account`. Does nothing when another wallet is on screen by then. */
export const refreshCollectiblesFarmsUserData = async (account: string): Promise<void> => {
  if (requestedAccount === account) await fetchCollectiblesFarmsUserData(account)
}

export const cfupdateUserRewardTokenAllowance = async (cfId: CollectiblesFarmId, account: string): Promise<void> => {
  const allowancesRewardTokens = await fetchCollectiblesFarmsRewardTokenAllowance(account)
  updateCollectiblesFarmsUserData({
    cfId,
    field: 'allowancesRewardToken',
    value: allowancesRewardTokens[cfId],
    account,
  })
}

export const cfupdateUserIsApprovedForAl = async (cfId: CollectiblesFarmId, account: string): Promise<void> => {
  const isApprovedForAlls = await fetchCollectiblesFarmsIsApprovedForAll(account)
  updateCollectiblesFarmsUserData({ cfId, field: 'isApprovedForAll', value: isApprovedForAlls[cfId], account })
}

export const cfupdateUserCollectiblesBalance = async (cfId: CollectiblesFarmId, account: string): Promise<void> => {
  const collectiblesBalances = await fetchUserCollectiblesBalance(account)
  updateCollectiblesFarmsUserData({ cfId, field: 'collectiblesBalance', value: collectiblesBalances[cfId], account })
}

export const cfupdateUserCollectiblesUse = async (cfId: CollectiblesFarmId, account: string): Promise<void> => {
  const collectiblesUses = await fetchUserCollectiblesUses(account)
  updateCollectiblesFarmsUserData({ cfId, field: 'collectiblesUse', value: collectiblesUses[cfId], account })
}

export const cfupdateUserBalances = async (cfId: CollectiblesFarmId, account: string): Promise<void> => {
  const nftBalances = await fetchUserBalances(account)
  updateCollectiblesFarmsUserData({ cfId, field: 'nftBalance', value: nftBalances[cfId], account })
}

export const cfupdateUserRewardsHarvested = async (cfId: CollectiblesFarmId, account: string): Promise<void> => {
  const rewardsHarvestedss = await fetchUserRewardsHarvested(account)
  updateCollectiblesFarmsUserData({ cfId, field: 'rewardsHarvested', value: rewardsHarvestedss[cfId], account })
}

export const cfupdateUserExtraRewardsHarvested = async (cfId: CollectiblesFarmId, account: string): Promise<void> => {
  const extraRewardsHarvesteds = await fetchUserExtraRewardsHarvested(account)
  updateCollectiblesFarmsUserData({
    cfId,
    field: 'extraRewardsHarvested',
    value: extraRewardsHarvesteds[cfId],
    account,
  })
}
