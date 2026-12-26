import React, { useState } from 'react'
import styled from 'styled-components'
import { ChevronDownIcon, Text, useMatchBreakpoints } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import { NftItemProps } from '../selectNfts'
import { ListingTags, OwnershipTags, TagRow } from '../NftTags'
import { useCanTradeNft } from '../useNftActions'
import NftRowDetails from './NftRowDetails'

const StyledTr = styled.tr`
  cursor: pointer;
  border-bottom: 2px solid ${({ theme }) => theme.colors.cardBorder};
`

const Cell = styled.td`
  color: ${({ theme }) => theme.colors.text};
  padding: 24px 8px 24px 20px;

  ${({ theme }) => theme.mediaQueries.xl} {
    padding-right: 32px;
  }
`

const Image = styled.img`
  width: 100px;
  min-width: 100px;
`

const Stack = styled.div`
  display: grid;
  gap: 24px;
`

const Label = styled.div`
  font-size: 12px;
  color: ${({ theme }) => theme.colors.textSubtle};
`

// The whole row opens the details. This button is what the keyboard and screen readers get: its click bubbles to the row.
const DetailsButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  width: 100%;
  padding: 8px 0;
  border: 0;
  background: transparent;
  color: ${({ theme }) => theme.colors.primary};
  font: inherit;
  cursor: pointer;
`

const ArrowIcon = styled(ChevronDownIcon)<{ $expanded: boolean }>`
  transform: rotate(${({ $expanded }) => ($expanded ? 180 : 0)}deg);
  height: 20px;
`

const NftRow: React.FC<NftItemProps> = (props) => {
  const { nft, tokenIds = [], isProfilePic, variant } = props
  const [isExpanded, setIsExpanded] = useState(false)
  const { t } = useTranslation()
  const { isXl, isXs } = useMatchBreakpoints()
  const canTrade = useCanTradeNft(variant)

  const image = <Image src={`/images/nfts/${nft.images.lg}`} alt={nft.name} loading="lazy" decoding="async" />
  const name = <Text bold>{nft.name}</Text>
  const description = (
    <div>
      <Label>{t('Description')}</Label>
      <Text>{t(nft.description)}</Text>
    </div>
  )
  const tags = (
    <TagRow>
      <OwnershipTags isOwned={tokenIds.length > 0} isProfilePic={isProfilePic} variant={variant} />
      {canTrade && <ListingTags nft={nft} variant={variant} />}
    </TagRow>
  )

  return (
    <>
      <StyledTr onClick={() => setIsExpanded(!isExpanded)}>
        {isXs ? (
          <Cell>
            <Stack>
              {image}
              {name}
              {description}
              {tags}
            </Stack>
          </Cell>
        ) : (
          <>
            <Cell>{image}</Cell>
            <Cell>{name}</Cell>
            <Cell>{description}</Cell>
            {isXl && <Cell>{tags}</Cell>}
          </>
        )}
        <Cell>
          <DetailsButton type="button" aria-expanded={isExpanded} aria-label={t('Details')}>
            {isXl && t('Details')}
            <ArrowIcon color="primary" $expanded={isExpanded} />
          </DetailsButton>
        </Cell>
      </StyledTr>
      {isExpanded && (
        <tr>
          <td colSpan={5}>
            <NftRowDetails {...props} />
          </td>
        </tr>
      )}
    </>
  )
}

export default NftRow
