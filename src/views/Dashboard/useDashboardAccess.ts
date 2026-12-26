import { useCallback } from 'react'
import useLoader from 'hooks/useLoader'
import usersApi from 'utils/calls/users'

/** The dashboard pages opened to a user, by their own access or their user type's. */
const readUserPages = async (userId: string) => {
  const [ownAccess, users] = await Promise.all([
    usersApi.readUserAccessByUserId(userId),
    usersApi.readUserByUserId(userId),
  ])
  const userType = users[0]?.data.userType
  const typeAccess = userType ? await usersApi.readUserAccessByUserTypeCode(userType) : []
  return new Set([...ownAccess, ...typeAccess].map(({ data }) => data.userAccessPageShortName))
}

/** `pages` holds their short names, or is null until they are loaded. */
const useDashboardAccess = (userId: string) => {
  const load = useCallback(async () => (userId ? readUserPages(userId) : new Set<string>()), [userId])
  const { data: pages, failed, reload } = useLoader(load)
  return { pages, failed, reload }
}

export default useDashboardAccess
