import React, { useState } from 'react'
import styled from 'styled-components'
import {
  Button,
  Card,
  CardBody,
  CardFooter,
  ChevronDownIcon,
  ChevronUpIcon,
  Flex,
  Heading,
  Text,
} from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import { ClaimButton, MarketLinks, TransferButton } from './NftActions'
import { NftItemProps } from './selectNfts'
import NftPreview from './NftPreview'
import { ListingTags, OwnershipTags, TagRow } from './NftTags'
import { useCanTradeNft, useNftClaim } from './useNftActions'

const Header = styled(Flex)`
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 28px;
`

const DetailsButton = styled(Button).attrs({ variant: 'text' })`
  height: auto;
  padding: 16px 24px;

  &:hover:not(:disabled):not(:active) {
    background-color: transparent;
  }

  &:focus:not(:active) {
    box-shadow: none;
  }
`

const InfoBlock = styled.div`
  display: grid;
  gap: 24px;
  padding: 24px;
`

const Claim = styled.div`
  display: grid;
  margin-top: 24px;
`

const NftCard: React.FC<NftItemProps> = ({ nft, tokenIds = [], isProfilePic, variant, refresh }) => {
  const [isOpen, setIsOpen] = useState(false)
  const { t } = useTranslation()
  const canTrade = useCanTradeNft(variant)
  const { canClaim, refreshClaim } = useNftClaim(nft, variant)
  const isOwned = tokenIds.length > 0
  const Icon = isOpen ? ChevronUpIcon : ChevronDownIcon

  const handleClaimed = () => {
    refresh()
    refreshClaim()
  }

  return (
    <Card isActive={isOwned}>
      <NftPreview nft={nft} isOwned={isOwned} />
      <CardBody>
        <Header>
          <Heading>{nft.name}</Heading>
          <OwnershipTags isOwned={isOwned} isProfilePic={isProfilePic} variant={variant} />
        </Header>
        {canTrade && (
          <TagRow style={{ marginTop: 16 }}>
            <ListingTags nft={nft} variant={variant} />
          </TagRow>
        )}
        {canClaim && (
          <Claim>
            <ClaimButton nft={nft} onSuccess={handleClaimed} />
          </Claim>
        )}
      </CardBody>
      <CardFooter p="0">
        <DetailsButton
          width="100%"
          aria-expanded={isOpen}
          endIcon={<Icon width="24px" color="primary" />}
          onClick={() => setIsOpen(!isOpen)}
        >
          {t('Details')}
        </DetailsButton>
        {isOpen && (
          <InfoBlock>
            <Text as="p" color="textSubtle" textAlign="center">
              {t(nft.description)}
            </Text>
            {nft.requirement && (
              <Text as="p" color="textSubtle" textAlign="center">
                {t(nft.requirement)}
              </Text>
            )}
            {canTrade && <MarketLinks nft={nft} isOwned={isOwned} />}
            {isOwned && <TransferButton nft={nft} tokenIds={tokenIds} onSuccess={refresh} />}
          </InfoBlock>
        )}
      </CardFooter>
    </Card>
  )
}

export default NftCard
