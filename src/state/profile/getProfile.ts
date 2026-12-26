import Cookies from 'js-cookie'
import { getProfileContract } from 'utils/contractHelpers'
import { Nft } from 'config/constants/types'
import { getNftByTokenId } from 'utils/collectibles'
import usernamesApi from 'utils/calls/usernames'
import usersApi from 'utils/calls/users'
import { Profile } from 'state/types'
import { getTeam } from 'state/teams/helpers'
import { getAvatarUrl, transformProfileResponse } from './helpers'

const profileContract = getProfileContract()

export interface GetProfileResponse {
  hasRegistered: boolean
  profile?: Profile
}

const USERNAME_TIMEOUT = 3000

/** The name the wallet chose, or an empty one. A wallet that is seen for the first time gets a record. */
const getUsername = async (account: string): Promise<string> => {
  try {
    const [record] = await usernamesApi.readUsernameByUserId(account)
    if (record) return record.data.username ?? ''
    usernamesApi.createUsernames({ userId: account, username: '' }).catch(console.error)
  } catch (error) {
    // The profile itself is on chain, and shows without a name.
    console.error(error)
  }
  return ''
}

const createMissingUser = async (userId: string, profile: Profile): Promise<void> => {
  const users = await usersApi.readUserByUserId(userId)
  if (users.length === 0) {
    await usersApi.createUsers({ userId, username: '', hasRegistered: true, profile })
  }
}

const getProfile = async (address: string): Promise<GetProfileResponse> => {
  try {
    const hasRegistered = (await profileContract.hasRegistered(address)) as boolean

    if (!hasRegistered) {
      return { hasRegistered, profile: null }
    }

    const profileResponse = await profileContract.getUserProfile(address)
    const { userId, points, teamId, tokenId, accountTypeId, nftAddress, isActive } =
      transformProfileResponse(profileResponse)
    // The profile does not wait for a slow database: it then shows without the name.
    const noUsername = new Promise<string>((resolve) => {
      setTimeout(() => resolve(''), USERNAME_TIMEOUT)
    })
    const [team, username] = await Promise.all([getTeam(teamId), Promise.race([getUsername(address), noUsername])])

    // If the profile is not active the tokenId returns 0, which is still a valid token id
    // so only fetch the nft data if active
    let nft: Nft
    if (isActive) {
      nft = await getNftByTokenId(nftAddress, tokenId)

      // Save the preview image in a cookie so it can be used on the exchange
      Cookies.set(`profile_${address}`, JSON.stringify({ username, avatar: getAvatarUrl(nft) }), {
        domain: 'plantswap.finance',
        secure: true,
        expires: 30,
      })
    }

    const profile = {
      userId,
      points,
      teamId,
      tokenId,
      accountTypeId,
      username,
      nftAddress,
      isActive,
      nft,
      team,
    } as Profile

    createMissingUser(address, profile).catch(console.error)

    return { hasRegistered, profile }
  } catch (error) {
    return null
  }
}

export default getProfile
