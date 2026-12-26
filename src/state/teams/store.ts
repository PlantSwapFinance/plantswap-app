import { create } from 'zustand'
import { devtools } from 'zustand/middleware'
import teamsList from 'config/constants/teams'
import { Team } from 'config/constants/types'
import { TeamsById, TeamsState } from '../types'
import { getTeam, getTeams } from './helpers'

const teamsById: TeamsById = Object.fromEntries(teamsList.map((team) => [team.id, team]))

export const initialState: TeamsState = {
  isInitialized: false,
  isLoading: true,
  data: teamsById,
}

export const useTeamsStore = create<TeamsState>()(devtools(() => initialState, { name: 'teams' }))

export const fetchStart = (): void => {
  useTeamsStore.setState({ isLoading: true }, false, 'teams/fetchStart')
}
export const fetchFailed = (): void => {
  useTeamsStore.setState({ isLoading: false, isInitialized: true }, false, 'teams/fetchFailed')
}
export const teamFetchSucceeded = (team: Team): void => {
  useTeamsStore.setState(
    (state) => ({ isInitialized: true, isLoading: false, data: { ...state.data, [team.id]: team } }),
    false,
    'teams/teamFetchSucceeded',
  )
}
export const teamsFetchSucceeded = (data: TeamsById): void => {
  useTeamsStore.setState({ isInitialized: true, isLoading: false, data }, false, 'teams/teamsFetchSucceeded')
}

export const fetchTeam = async (teamId: number): Promise<void> => {
  try {
    fetchStart()
    const team = await getTeam(teamId)
    teamFetchSucceeded(team)
  } catch {
    fetchFailed()
  }
}

export const fetchTeams = async (): Promise<void> => {
  try {
    fetchStart()
    teamsFetchSucceeded(await getTeams())
  } catch {
    fetchFailed()
  }
}
