import React from 'react'
import styled from 'styled-components'
import { Text } from '@plantswap/uikit'
import ConnectWalletButton from 'components/ConnectWalletButton'
import { useTranslation } from 'contexts/Localization'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import { ClaimButton, MarketLinks, TransferButton } from '../NftActions'
import { NftItemProps } from '../selectNfts'
import { useCanTradeNft, useNftClaim } from '../useNftActions'

const Container = styled.div`
  display: grid;
  gap: 24px;
  padding: 24px 16px;
`

const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;
`

const NftRowDetails: React.FC<NftItemProps> = ({ nft, tokenIds = [], variant, refresh }) => {
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()
  const canTrade = useCanTradeNft(variant)
  const { canClaim, refreshClaim } = useNftClaim(nft, variant)
  const isOwned = tokenIds.length > 0

  const handleClaimed = () => {
    refresh()
    refreshClaim()
  }

  return (
    <Container>
      {nft.requirement && (
        <div>
          <Text>{t('Requirement')}</Text>
          <Text>{t(nft.requirement)}</Text>
        </div>
      )}
      {account ? (
        <Actions>
          {canClaim && <ClaimButton nft={nft} onSuccess={handleClaimed} />}
          {variant === 'collectibles' && !canClaim && !isOwned && (
            <Text>{t(`You can't claim more of this token serie`)}</Text>
          )}
          {canTrade && <MarketLinks nft={nft} isOwned={isOwned} />}
          {isOwned && <TransferButton nft={nft} tokenIds={tokenIds} onSuccess={refresh} />}
        </Actions>
      ) : (
        <ConnectWalletButton width="100%" />
      )}
    </Container>
  )
}

export default NftRowDetails
