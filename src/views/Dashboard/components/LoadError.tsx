import React from 'react'
import { Button, Flex, Text } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'

/** Shown in place of data that could not be read. */
const LoadError: React.FC<{ onRetry: () => void }> = ({ onRetry }) => {
  const { t } = useTranslation()

  return (
    <Flex alignItems="center" flexWrap="wrap" role="alert" mb="16px" style={{ gap: '16px' }}>
      <Text color="failure">{t('Something went wrong')}</Text>
      <Button type="button" scale="sm" variant="secondary" onClick={onRetry}>
        {t('Retry')}
      </Button>
    </Flex>
  )
}

export default LoadError
