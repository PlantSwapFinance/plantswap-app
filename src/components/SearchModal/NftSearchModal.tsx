import { useState } from 'react'
import {
  Card,
  CardBody,
  ModalContainer,
  ModalHeader,
  ModalTitle,
  ModalCloseButton,
  InjectedModalProps,
  ModalBody,
  Heading,
  Flex,
  Text,
  Button,
} from '@plantswap/uikit'
import { useGetCollectibles } from 'state/hooks'
import styled from 'styled-components'
import { useTranslation } from 'contexts/Localization'
import NftSelectionCard from './NftSelectionCard'

const Footer = styled.div`
  width: 100%;
  background-color: ${({ theme }) => theme.colors.backgroundAlt};
  text-align: center;
`

const StyledModalContainer = styled(ModalContainer)`
  max-width: 420px;
  width: 100%;
`

const StyledModalBody = styled(ModalBody)`
  padding: 24px;
`

interface NftSearchModalProps extends InjectedModalProps {
  /** Not called yet: the market has no state to keep the chosen NFT in, so the button is off. */
  onNftSelect: (tokenId: number) => void
}

export default function NftSearchModal({ onDismiss = () => null }: NftSearchModalProps) {
  const [selectedNft, setSelectedNft] = useState<number>(0)
  const { t } = useTranslation()
  const { nftsInWallet, tokenIds } = useGetCollectibles()

  return (
    <StyledModalContainer minWidth="320px">
      <ModalHeader>
        <ModalTitle>
          <Heading>{t('Select a Nft contract')}</Heading>
        </ModalTitle>
        <ModalCloseButton onDismiss={onDismiss} />
      </ModalHeader>
      <StyledModalBody>
        {nftsInWallet.length > 0 ? (
          <Card mb="24px">
            <CardBody>
              {nftsInWallet.map((walletNft) => {
                const [firstTokenId] = tokenIds[walletNft.identifier]

                return (
                  <NftSelectionCard
                    name="profilePicture"
                    key={walletNft.identifier}
                    value={firstTokenId}
                    image={`/images/nfts/${walletNft.images.md}`}
                    isChecked={firstTokenId === selectedNft}
                    onChange={(value) => setSelectedNft(parseInt(value, 10))}
                  >
                    <Text bold>{walletNft.name}</Text>
                  </NftSelectionCard>
                )
              })}
            </CardBody>
          </Card>
        ) : (
          <Flex justifyContent="center" p="32px">
            <Text fontSize="20px" bold color="textDisabled">
              {t('No NFTs Found')}
            </Text>
          </Flex>
        )}
      </StyledModalBody>
      <Footer>
        <Button disabled id="selectWalletNft">
          {t('Select Nft')}
        </Button>
      </Footer>
    </StyledModalContainer>
  )
}
