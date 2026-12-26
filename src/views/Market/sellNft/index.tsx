import React from 'react'
import { useTranslation } from 'contexts/Localization'
import ActivationToggle from '../components/ActivationToggle'
import OfferForm from '../components/OfferForm'

const SellNft: React.FC = () => {
  const { t } = useTranslation()

  return (
    <OfferForm
      title={t('Sell your Collectibles')}
      nftLabel={t('Place sell offer for')}
      paymentLabel={t('Exchange for')}
      priceLabel={t('Sell price')}
      amountLabel={t('Minimum price')}
      submitLabel={t('Place for sell')}
      options={<ActivationToggle />}
    />
  )
}

export default SellNft
