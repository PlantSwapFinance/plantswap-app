import React from 'react'
import { useTranslation } from 'contexts/Localization'
import ActivationToggle from '../components/ActivationToggle'
import OfferForm from '../components/OfferForm'

const MakeOffer: React.FC = () => {
  const { t } = useTranslation()

  return (
    <OfferForm
      title={t('Place a buy offer')}
      nftLabel={t('Place buy offer for')}
      paymentLabel={t('Offer in exchange for')}
      priceLabel={t('Your offer')}
      amountLabel={t('Token quantity')}
      submitLabel={t('Submit your offer')}
      options={<ActivationToggle />}
    />
  )
}

export default MakeOffer
