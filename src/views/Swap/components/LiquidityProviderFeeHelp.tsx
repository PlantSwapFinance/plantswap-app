import { Text } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'

const LiquidityProviderFeeHelp = () => {
  const { t } = useTranslation()

  return (
    <>
      <Text mb="12px">{t('For each trade a 0.25% fee is paid')}</Text>
      <Text>{t('- 0.17% to LP token holders')}</Text>
      <Text>{t('- 0.03% to the Treasury')}</Text>
      <Text>{t('- 0.05% towards PLANT buyback and burn')}</Text>
    </>
  )
}

export default LiquidityProviderFeeHelp
