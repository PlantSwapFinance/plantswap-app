import React from 'react'
import { Box, LinkExternal, Text } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import { FUND_EXPLORER_URL } from 'config/constants/fundContent'
import { DEVELOPMENT_FUND_SPLIT, DEVELOPMENT_FUND_WALLET } from 'config/constants/fundWallets'

/** Who receives the donation and what it pays for. Shown on the form and again before confirming. */
const DonationRecipient: React.FC<{ isNative: boolean }> = ({ isNative }) => {
  const { t } = useTranslation()

  return (
    <Box>
      <Text color="textSubtle" mb="4px">
        {t('Recipient')}
      </Text>
      <Text bold>{t('PlantSwap Development Fund')}</Text>
      <Text small mb="4px" style={{ wordBreak: 'break-all' }}>
        {DEVELOPMENT_FUND_WALLET}
      </Text>
      <LinkExternal small href={FUND_EXPLORER_URL} mb="16px">
        {t('View on BscScan')}
      </LinkExternal>
      <Text small color="textSubtle">
        {isNative
          ? t('BNB stays in this wallet to pay the gas of its transfers. To fund trees and burns, donate a token.')
          : t('The fund is split: %trees%% plants trees, %burn%% burns PLANT, %treasury%% pays operating expenses.', {
              trees: DEVELOPMENT_FUND_SPLIT.trees / 100,
              burn: DEVELOPMENT_FUND_SPLIT.burn / 100,
              treasury: DEVELOPMENT_FUND_SPLIT.treasury / 100,
            })}
      </Text>
    </Box>
  )
}

export default DonationRecipient
