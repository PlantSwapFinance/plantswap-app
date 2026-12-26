import React from 'react'
import styled from 'styled-components'
import { AuctionIcon, Farmer2Icon, HarvestIcon, PlantRoundIcon, Tag, WalletIcon } from '@plantswap/uikit'
import { Nft } from 'config/constants/types'
import { useTranslation } from 'contexts/Localization'
import { isOnAuction, NftVariant } from './selectNfts'

export const TagRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`

const Icon = styled.span`
  display: inline-flex;

  & > svg {
    fill: currentColor;
  }
`

interface OwnershipTagsProps {
  isOwned: boolean
  isProfilePic: boolean
  variant: NftVariant
}

/** Whether the wallet holds the NFT. The market has less room, so it shows the icons alone. */
export const OwnershipTags: React.FC<OwnershipTagsProps> = ({ isOwned, isProfilePic, variant }) => {
  const { t } = useTranslation()
  const isCompact = variant === 'market'
  const inWallet = t('In Wallet')
  const profilePic = t('Profile Pic')

  return (
    <>
      {isOwned &&
        (isCompact ? (
          <Tag outline variant="secondary">
            <Icon role="img" aria-label={inWallet} title={inWallet}>
              <WalletIcon width={18} />
            </Icon>
          </Tag>
        ) : (
          <Tag outline variant="secondary">
            {inWallet}
          </Tag>
        ))}
      {isProfilePic &&
        (isCompact ? (
          <Tag outline variant="success">
            <Icon role="img" aria-label={profilePic} title={profilePic}>
              <Farmer2Icon width={18} />
            </Icon>
          </Tag>
        ) : (
          <Tag outline variant="success">
            {profilePic}
          </Tag>
        ))}
    </>
  )
}

/** How the NFT is listed on the market. The figures are placeholders, see `isOnAuction`. */
export const ListingTags: React.FC<{ nft: Nft; variant: NftVariant }> = ({ nft, variant }) => {
  const { t } = useTranslation()

  if (variant === 'collectibles') {
    return (
      <>
        <Tag outline variant="success" startIcon={<AuctionIcon />}>
          {t('Auction in progress')}
        </Tag>
        <Tag outline variant="success" startIcon={<HarvestIcon />}>
          {t('Available to buy')}
        </Tag>
      </>
    )
  }

  const onAuction = isOnAuction(nft)
  return (
    <>
      <Tag outline variant="success" endIcon={<PlantRoundIcon width={18} />}>
        {onAuction ? t('Best bid 5') : t('Buy for 4')}&nbsp;
      </Tag>
      {onAuction && (
        <Tag outline variant="warning" startIcon={<AuctionIcon width={18} />}>
          {t('End in 8h 15m')}
        </Tag>
      )}
    </>
  )
}
