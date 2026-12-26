import React from 'react'
import NftPage from 'components/Nft/NftPage'
import { useTranslation } from 'contexts/Localization'

const Market: React.FC = () => {
  const { t } = useTranslation()

  return <NftPage title={t('Plantswap Market')} variant="market" />
}

export default Market
