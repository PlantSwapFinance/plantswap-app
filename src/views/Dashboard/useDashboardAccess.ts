import { useCallback } from 'react'
import useLoader from 'hooks/useLoader'
import usersApi from 'utils/calls/users'

const readTypeAccess = async (userId: string) => {
  const [user] = await usersApi.readUserByUserId(userId)
  return user?.data.userType ? usersApi.readUserAccessByUserTypeCode(user.data.userType) : []
}

/**
 * The dashboard pages opened to a user, by their own access or their user type's. When one of the two
 * cannot be read, the pages of the other still show.
 */
export const readUserPages = async (userId: string): Promise<Set<string>> => {
  const results = await Promise.allSettled([usersApi.readUserAccessByUserId(userId), readTypeAccess(userId)])
  const rows = results.flatMap((result) => (result.status === 'fulfilled' ? result.value : []))
  const failure = results.find((result) => result.status === 'rejected')
  if (failure) {
    if (rows.length === 0) throw failure.reason
    console.error(failure.reason)
  }
  return new Set(rows.map(({ data }) => data.userAccessPageShortName))
}

/** `pages` holds their short names, or is null until they are loaded. */
const useDashboardAccess = (userId: string) => {
  const load = useCallback(async () => (userId ? readUserPages(userId) : new Set<string>()), [userId])
  const { data: pages, failed, reload } = useLoader(load)
  return { pages, failed, reload }
}

export default useDashboardAccess
