import React from 'react'
import NftPage from 'components/Nft/NftPage'
import { useTranslation } from 'contexts/Localization'

const Collectibles: React.FC = () => {
  const { t } = useTranslation()

  return <NftPage title={t('Collectibles')} variant="collectibles" />
}

export default Collectibles
