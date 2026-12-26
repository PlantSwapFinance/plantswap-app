import React from 'react'
import { NoProfileAvatarIcon } from '@plantswap/uikit'
import { Profile } from 'state/types'
import styled from 'styled-components'

export interface ProfileAvatarProps {
  profile: Profile
}

const TeamAvatar = styled.img`
  border: 1px solid ${({ theme }) => theme.card.background};
  border-radius: 50%;
  bottom: 0px;
  position: absolute;
  right: 0px;
  min-width: 20px;
  min-height: 20px;
  width: 37.5%;
  height: 37.5%;
  z-index: 5;

  ${({ theme }) => theme.mediaQueries.sm} {
    border-width: 2px;
  }
`

const AvatarWrapper = styled.div<{ $picture?: string }>`
  ${({ $picture }) => $picture && `background-image: url('/images/nfts/${$picture}');`}
  background-repeat: no-repeat;
  background-size: cover;
  border-radius: 50%;
  position: relative;
  width: 100%;
  height: 100%;

  & > img {
    border-radius: 50%;
  }
`

const NoPicture = styled(NoProfileAvatarIcon)`
  width: 100%;
  height: 100%;
`

/** The NFT and the team come from their own requests: either can be missing from a profile that exists. */
const ProfileAvatar: React.FC<ProfileAvatarProps> = ({ profile }) => {
  const picture = profile.nft?.images?.md
  const teamPicture = profile.team?.images?.alt

  return (
    <AvatarWrapper $picture={picture}>
      {(!profile.isActive || !picture) && <NoPicture />}
      {teamPicture && <TeamAvatar src={`/images/teams/${teamPicture}`} alt={profile.team.name} />}
    </AvatarWrapper>
  )
}

export default ProfileAvatar
