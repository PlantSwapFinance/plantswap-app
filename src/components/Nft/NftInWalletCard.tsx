import React from 'react'
import { Card, CardBody, Flex, Heading, Text } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'

const NftInWalletCard: React.FC = () => {
  const { t } = useTranslation()

  return (
    <Card>
      <CardBody>
        <Flex alignItems="start">
          <img src="/images/present.svg" alt="" width={56} style={{ marginRight: 16 }} />
          <div style={{ flex: 1 }}>
            <Heading mb="8px">{t('NFT in wallet')}</Heading>
            <Text>{t('Trade in your NFT for PLANT, or just keep it for your collection.')}</Text>
          </div>
        </Flex>
      </CardBody>
    </Card>
  )
}

export default NftInWalletCard
