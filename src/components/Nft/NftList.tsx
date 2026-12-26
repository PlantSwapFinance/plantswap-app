import React, { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import styled from 'styled-components'
import { Flex, Text } from '@plantswap/uikit'
import nfts from 'config/constants/nfts'
import { Nft } from 'config/constants/types'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import useViewMode from 'hooks/useViewMode'
import Loading from 'components/Loading'
import ToggleView, { ViewMode } from 'components/ToggleView'
import { fetchWalletNfts } from 'state/collectibles'
import { useGetCollectibles } from 'state/hooks'
import { useProfile } from 'state/profile/hooks'
import { useTranslation } from 'contexts/Localization'
import NftCard from './NftCard'
import { NftItemProps, NftOwnership, NftSort, NftVariant, selectNfts } from './selectNfts'
import NftListControls, { NftListControlToggle } from './NftListControls'
import NftTable from './NftTable'

const PAGE_SIZE = 8

const NftGrid = styled.div<{ $columns: number }>`
  display: grid;
  grid-gap: 32px;
  grid-template-columns: 1fr;
  padding-bottom: 24px;
  padding-top: 24px;

  ${({ theme }) => theme.mediaQueries.sm} {
    grid-template-columns: repeat(2, 1fr);
  }

  ${({ theme }) => theme.mediaQueries.md} {
    grid-template-columns: repeat(${({ $columns }) => $columns}, 1fr);
  }
`

const StyledToggleView = styled(ToggleView)`
  margin-right: 0;

  ${({ theme }) => theme.mediaQueries.sm} {
    margin-right: 16px;
  }
`

/** The NFTs of PlantSwap as cards or a table, for the collectibles and the market pages. */
const NftList: React.FC<{ variant: NftVariant }> = ({ variant }) => {
  const isMarket = variant === 'market'
  const { pathname } = useLocation()
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()
  const { tokenIds, isInitialized } = useGetCollectibles()
  const { profile } = useProfile()
  // The view on show is in the URL (?view=card or list).
  const [viewMode, setViewMode] = useViewMode({ localStorageKey: 'plant_collectibles_view' })
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<NftSort>('hot')
  const [ownership, setOwnership] = useState<NftOwnership>(pathname.includes('history') ? 'owned' : 'all')
  const [auctionOnly, setAuctionOnly] = useState(false)
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const loadMoreRef = useRef<HTMLDivElement>(null)

  // The profile contract holds the NFT of the profile picture, so the wallet no longer lists it.
  const isProfilePic = (nft: Nft) => profile?.nft?.identifier === nft.identifier

  const selectedNfts = selectNfts(nfts, {
    isOwned: (nft) => Boolean(tokenIds[nft.identifier]) || isProfilePic(nft),
    ownership,
    auctionOnly,
    query,
    sort,
  })
  const items = selectedNfts.slice(0, visibleCount).map((nft): NftItemProps => ({
    nft,
    tokenIds: tokenIds[nft.identifier],
    isProfilePic: isProfilePic(nft),
    variant,
    refresh: () => fetchWalletNfts(account),
  }))

  const hasMore = selectedNfts.length > visibleCount
  const isReadingWallet = Boolean(account) && !isInitialized && ownership !== 'all'

  // Observes again after each page: a sentinel that is still on screen then asks for the next one.
  useEffect(() => {
    if (!hasMore) return undefined

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisibleCount((count) => count + PAGE_SIZE)
        }
      },
      // The margin above counts a sentinel scrolled past in one jump (End key, scrollbar) as reached.
      { rootMargin: '100000px 0px 0px 0px', threshold: 1 },
    )
    observer.observe(loadMoreRef.current)
    return () => observer.disconnect()
  }, [hasMore, visibleCount])

  const toggles: NftListControlToggle[] = [
    {
      label: t('In Wallet'),
      checked: ownership === 'owned',
      onChange: (checked) => setOwnership(checked ? 'owned' : 'all'),
    },
  ]
  if (isMarket) {
    toggles.push(
      { label: t('Only auction'), checked: auctionOnly, onChange: setAuctionOnly },
      {
        label: t("Only collectibles I don't have"),
        checked: ownership === 'missing',
        onChange: (checked) => setOwnership(checked ? 'missing' : 'all'),
      },
    )
  }

  const renderItems = () => {
    if (items.length === 0) {
      return isReadingWallet ? null : (
        <Flex justifyContent="center" p="32px">
          <Text fontSize="20px" bold color="textDisabled">
            {t('No NFTs Found')}
          </Text>
        </Flex>
      )
    }

    if (viewMode === ViewMode.TABLE) {
      return <NftTable items={items} />
    }

    return (
      <NftGrid $columns={isMarket ? 5 : 4}>
        {items.map((item) => (
          <NftCard key={item.nft.identifier} {...item} />
        ))}
      </NftGrid>
    )
  }

  return (
    <>
      <NftListControls
        viewToggle={
          <StyledToggleView id={isMarket ? 'clickGarden' : 'clickPool'} viewMode={viewMode} onToggle={setViewMode} />
        }
        toggles={toggles}
        sortOptions={[
          { label: t('Hot'), value: 'hot' },
          { label: t('Name'), value: 'name' },
          { label: t('GardenerId'), value: 'variantId' },
          { label: t('Identifier'), value: 'identifier' },
        ]}
        onSortChange={(option) => setSort(option.value)}
        searchPlaceholder={isMarket ? t('Search Offers') : t('Search Collectibles')}
        onSearchChange={(event) => setQuery(event.target.value)}
      />
      {renderItems()}
      {(hasMore || isReadingWallet) && (
        <Flex justifyContent="center">
          <Loading />
        </Flex>
      )}
      <div ref={loadMoreRef} />
    </>
  )
}

export default NftList
