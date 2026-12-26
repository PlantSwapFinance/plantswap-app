import React from 'react'
import styled from 'styled-components'
import { Text } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import { formatBurned } from './protocolGrowth'

/** In the margin under the plant, so nothing moves when the number comes. */
const Caption = styled(Text)`
  position: absolute;
  top: 100%;
  left: 50%;
  transform: translateX(-50%);
  white-space: nowrap;
`

/** What the plant on its own stands for, in words. */
const BurnCaption: React.FC<{ burned: number | undefined }> = ({ burned }) => {
  const { t } = useTranslation()
  if (burned === undefined) return null
  return (
    <Caption fontSize="14px" lineHeight="20px">
      {t('Grown by %amount% PLANT burned', { amount: formatBurned(burned) })}
    </Caption>
  )
}

export default BurnCaption
