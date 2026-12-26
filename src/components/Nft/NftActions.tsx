import React from 'react'
import {
  AuctionIcon,
  BidIcon,
  Button,
  HarvestIcon,
  MegaphoneIcon,
  SchoolIcon,
  SuperMarketIcon,
  SyncAltIcon,
  useModal,
} from '@plantswap/uikit'
import { Nft } from 'config/constants/types'
import { useTranslation } from 'contexts/Localization'
import ClaimNftModal from './ClaimNftModal'
import TransferNftModal from './TransferNftModal'

export const ClaimButton: React.FC<{ nft: Nft; onSuccess: () => void }> = ({ nft, onSuccess }) => {
  const { t } = useTranslation()
  const [onPresentClaimModal] = useModal(<ClaimNftModal nft={nft} onSuccess={onSuccess} />)

  return (
    <Button onClick={onPresentClaimModal} startIcon={<SchoolIcon />}>
      {t('Claim this NFT')}
    </Button>
  )
}

interface TransferButtonProps {
  nft: Nft
  tokenIds: number[]
  onSuccess: () => void
}

export const TransferButton: React.FC<TransferButtonProps> = ({ nft, tokenIds, onSuccess }) => {
  const { t } = useTranslation()
  const [onPresentTransferModal] = useModal(<TransferNftModal nft={nft} tokenIds={tokenIds} onSuccess={onSuccess} />)

  return (
    <Button variant="secondary" onClick={onPresentTransferModal} startIcon={<SyncAltIcon />}>
      {t('Transfer')}
    </Button>
  )
}

interface MarketLinkProps {
  to: string
  icon: React.ReactNode
  variant: 'secondary' | 'tertiary'
  children: React.ReactNode
}

const MarketLink: React.FC<MarketLinkProps> = ({ to, icon, variant, children }) => (
  <Button as="a" href={to} target="_blank" rel="noopener noreferrer" variant={variant} startIcon={icon}>
    {children}
  </Button>
)

/** Links to the market forms: selling for an owner, buying for everyone. */
export const MarketLinks: React.FC<{ nft: Nft; isOwned: boolean }> = ({ nft: { variationId }, isOwned }) => {
  const { t } = useTranslation()

  return (
    <>
      {isOwned && (
        <>
          <MarketLink to={`/market/sellNft/${variationId}`} variant="secondary" icon={<SuperMarketIcon />}>
            {t('Place for sale')}
          </MarketLink>
          <MarketLink to={`/market/createAuction/${variationId}`} variant="secondary" icon={<MegaphoneIcon />}>
            {t('Place for auction')}
          </MarketLink>
        </>
      )}
      <MarketLink to={`/market/makeOffer/${variationId}`} variant="tertiary" icon={<HarvestIcon />}>
        {t('Buy from %countSellOffer% sell offer', { countSellOffer: 7 })}
      </MarketLink>
      <MarketLink to={`/market/makeOffer/${variationId}`} variant="tertiary" icon={<AuctionIcon />}>
        {t('Bid on %countAuction% auction', { countAuction: 8 })}
      </MarketLink>
      <MarketLink to={`/market/buyNft/${variationId}`} variant="tertiary" icon={<BidIcon />}>
        {t('Place a buy offer')}
      </MarketLink>
    </>
  )
}
