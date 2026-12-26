import React from 'react'
import { useTranslation } from 'contexts/Localization'
import ActivationToggle from '../components/ActivationToggle'
import OfferForm from '../components/OfferForm'

const BuyNft: React.FC = () => {
  const { t } = useTranslation()

  return (
    <OfferForm
      title={t('Buy Collectibles')}
      nftLabel={t('Place buy offer for')}
      paymentLabel={t('Token or Collectible offer')}
      priceLabel={t('Your offer')}
      amountLabel={t('Token quantity')}
      submitLabel={t('Submit your offer')}
      options={<ActivationToggle />}
    />
  )
}

export default BuyNft
