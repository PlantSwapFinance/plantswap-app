import { Nft } from 'config/constants/types'
import { Profile } from 'state/types'

export type ProfileResponse = {
  0: string
  1: string
  2: string
  3: string
  4: string
  5: string
  6: boolean
}

export const transformProfileResponse = (profileResponse: ProfileResponse): Partial<Profile> => {
  const {
    0: userId,
    1: numberPoints,
    2: teamId,
    3: nftAddress,
    4: tokenId,
    5: accountTypeId,
    6: isActive,
  } = profileResponse

  return {
    userId: Number(userId),
    points: Number(numberPoints),
    teamId: Number(teamId),
    tokenId: Number(tokenId),
    accountTypeId: Number(accountTypeId),
    nftAddress,
    isActive,
  }
}

/** The profile picture, or undefined when the NFT is not known: its metadata could not be read. */
export const getAvatarUrl = (nft?: Nft | null): string | undefined =>
  nft?.images?.sm ? `https://plantswap.finance/images/nfts/${nft.images.sm}` : undefined
