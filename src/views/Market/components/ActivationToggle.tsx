import React, { useState } from 'react'
import { HelpIcon, Text, Toggle, useTooltip } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import { FormRow } from './OfferForm'

/** Lets the offer wait until more items are added to it. */
const ActivationToggle: React.FC = () => {
  const { t } = useTranslation()
  const [isActive, setIsActive] = useState(false)
  const { targetRef, tooltip, tooltipVisible } = useTooltip(
    <Text mb="12px">{t('Tip: If you want to add items to your transaction, wait to activate the transaction.')}</Text>,
    { placement: 'right-end', tooltipOffset: [0, 0] },
  )

  return (
    <FormRow>
      <Text>
        <label htmlFor="activate-offer">{t('Active this transaction')}</label>
        <span ref={targetRef}>
          <HelpIcon color="textSubtle" width="20px" ml="4px" />
        </span>
      </Text>
      {tooltipVisible && tooltip}
      <Toggle id="activate-offer" scale="md" checked={isActive} onChange={() => setIsActive(!isActive)} />
    </FormRow>
  )
}

export default ActivationToggle
