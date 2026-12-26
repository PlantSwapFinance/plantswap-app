import { create } from 'zustand'
import { devtools } from 'zustand/middleware'
import { AchievementState } from '../types'
import { getAchievements } from './helpers'

export const initialState: AchievementState = {
  data: [],
}

export const useAchievementsStore = create<AchievementState>()(devtools(() => initialState, { name: 'achievements' }))

/** The wallet whose achievements were last asked for. */
let requestedAccount: string | undefined
let request: Promise<void> | undefined

/** Reads the achievements of a wallet. The lists that show them at the same time share one request. */
export const fetchAchievements = (account: string): Promise<void> => {
  if (request && requestedAccount === account) return request
  requestedAccount = account
  request = getAchievements(account)
    .then((data) => {
      if (requestedAccount !== account) return
      useAchievementsStore.setState({ data }, false, 'achievements/setAchievements')
    })
    .catch(console.error)
    .finally(() => {
      if (requestedAccount === account) request = undefined
    })
  return request
}
