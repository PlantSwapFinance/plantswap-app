import React, { useEffect } from 'react'
import styled from 'styled-components'
import { Modal, Text, Button, Flex, InjectedModalProps } from '@plantswap/uikit'
import { useNavigate } from 'react-router-dom'
import { useCelebration } from 'components/Effects3D'
import { useTranslation } from 'contexts/Localization'
import nftList from 'config/constants/nfts'
import { Nft } from 'config/constants/types'
import { useProfile } from 'state/profile/hooks'
import { Profile } from 'state/types'

const NftImage = styled.img`
  border-radius: 50%;
  height: 128px;
  margin-bottom: 24px;
  width: 128px;
`

/** NFT identifier to the id of the team it is given to. */
const teamNftMap = {
  relaxPlantFarmer: 1,
  'easter-flipper': 2,
  'easter-plantr': 3,
}

const getClaimableNft = (profile?: Profile): Nft | undefined =>
  profile?.team && nftList.find((nft) => teamNftMap[nft.identifier] === profile.team.id)

interface NftGiveawayModalProps extends InjectedModalProps {
  /** More actions, under the claim button. */
  children?: React.ReactNode
}

const NftGiveawayModal: React.FC<NftGiveawayModalProps> = ({ onDismiss, children }) => {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const { profile } = useProfile()
  const celebrate = useCelebration()
  const nft = getClaimableNft(profile)

  const handleClick = () => {
    onDismiss()
    navigate('/collectibles')
  }

  useEffect(() => {
    const timeoutId = setTimeout(celebrate, 100)
    return () => clearTimeout(timeoutId)
  }, [celebrate])

  return (
    <Modal title={t('Congratulations!')} onDismiss={onDismiss}>
      <Flex flexDirection="column" alignItems="center" justifyContent="center">
        {nft && <NftImage src={`/images/nfts/${nft.images.md}`} alt={nft.name} />}
        <Text bold color="secondary" fontSize="24px" mb="24px">
          {t('You won a collectible!')}
        </Text>
        <Button onClick={handleClick}>{t('Claim now')}</Button>
        {children}
      </Flex>
    </Modal>
  )
}

export default NftGiveawayModal
