import React from 'react'
import { Text } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import { ProposalState } from 'state/types'
import formatDateTime from 'utils/formatDateTime'

interface TimeFrameProps {
  startDate: number
  endDate: number
  proposalState: ProposalState
}

const TimeFrame: React.FC<TimeFrameProps> = ({ startDate, endDate, proposalState }) => {
  const { t, currentLanguage } = useTranslation()
  const textProps = {
    fontSize: '16px',
    color: 'textSubtle',
    ml: '8px',
  }

  if (proposalState === ProposalState.CLOSED) {
    return <Text {...textProps}>{t('Ended %date%', { date: formatDateTime(endDate, currentLanguage.locale) })}</Text>
  }

  if (proposalState === ProposalState.PENDING) {
    return <Text {...textProps}>{t('Starts %date%', { date: formatDateTime(startDate, currentLanguage.locale) })}</Text>
  }

  return <Text {...textProps}>{t('Ends %date%', { date: formatDateTime(endDate, currentLanguage.locale) })}</Text>
}

export default TimeFrame
