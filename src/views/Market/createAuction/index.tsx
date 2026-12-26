import React, { useState } from 'react'
import { Text } from '@plantswap/uikit'
import { DatePicker, TimePicker } from 'components/DatePicker'
import { useTranslation } from 'contexts/Localization'
import OfferForm, { FormRow } from '../components/OfferForm'

const CreateAuction: React.FC = () => {
  const { t } = useTranslation()
  const [endDate, setEndDate] = useState<Date | null>(null)
  const [endTime, setEndTime] = useState<Date | null>(null)

  return (
    <OfferForm
      title={t('Auction your Collectibles')}
      nftLabel={t('Create auction for')}
      paymentLabel={t('Exchange for')}
      priceLabel={t('Minimum price')}
      amountLabel={t('Minimum price')}
      submitLabel={t('Place for auction')}
      terms={
        <div>
          <Text mb="8px">{t('Select a end to the auction')}:</Text>
          <FormRow mb="8px">
            <Text>{t('End Date')}</Text>
            <DatePicker name="endDate" selected={endDate} onChange={setEndDate} placeholderText="YYYY/MM/DD" />
          </FormRow>
          <FormRow>
            <Text>{t('End Time')}</Text>
            <TimePicker name="endTime" selected={endTime} onChange={setEndTime} placeholderText="00:00" />
          </FormRow>
        </div>
      }
    />
  )
}

export default CreateAuction
