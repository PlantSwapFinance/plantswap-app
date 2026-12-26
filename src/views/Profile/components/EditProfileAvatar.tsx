import React from 'react'
import styled from 'styled-components'
import { useModal } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import EditProfileModal from './EditProfileModal'
import ProfileAvatar, { ProfileAvatarProps } from './ProfileAvatar'

const EditOverlay = styled.div`
  background: rgba(0, 0, 0, 0.6) url('/images/camera.svg') no-repeat center center;
  background-size: 24px;
  border-radius: 50%;
  left: 0;
  height: 100%;
  opacity: 0;
  position: absolute;
  top: 0;
  transition: opacity 300ms;
  width: 100%;
  z-index: 3;

  ${({ theme }) => theme.mediaQueries.sm} {
    background-size: 48px;
  }
`

const StyledEditProfileAvatar = styled.button.attrs({ type: 'button' })`
  background: none;
  border: 0;
  border-radius: 50%;
  cursor: pointer;
  display: block;
  padding: 0;
  position: relative;

  &:hover,
  &:focus-visible {
    ${EditOverlay} {
      opacity: 1;
    }
  }
`

const AvatarWrapper = styled.div`
  height: 64px;
  width: 64px;

  ${({ theme }) => theme.mediaQueries.sm} {
    height: 128px;
    width: 128px;
  }
`

const EditProfileAvatar: React.FC<ProfileAvatarProps> = ({ profile }) => {
  const { t } = useTranslation()
  const [onEditProfileModal] = useModal(<EditProfileModal />, false)

  return (
    <StyledEditProfileAvatar aria-label={t('Edit Profile')} onClick={onEditProfileModal}>
      <AvatarWrapper>
        <ProfileAvatar profile={profile} />
      </AvatarWrapper>
      <EditOverlay />
    </StyledEditProfileAvatar>
  )
}

export default EditProfileAvatar
