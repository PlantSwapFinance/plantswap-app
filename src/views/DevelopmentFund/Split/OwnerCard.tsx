import React from 'react'
import { Button, Card, CardBody, Flex, Heading, LinkExternal, Message, Skeleton, Text } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import { getBscScanLink } from 'utils'
import { shortAddress } from './format'

/** Stands in for a card whose contract is being read, or could not be: `error` says so. */
export const OwnerCardPlaceholder: React.FC<{ error: string | null; onRetry: () => void }> = ({ error, onRetry }) => {
  const { t } = useTranslation()
  if (!error) return <Skeleton height="200px" mb="24px" />
  return (
    <Message variant="danger" mb="24px">
      <Flex alignItems="center" flexWrap="wrap" style={{ gap: '16px' }}>
        <Text>{error}</Text>
        <Button scale="sm" variant="secondary" onClick={onRetry}>
          {t('Retry')}
        </Button>
      </Flex>
    </Message>
  )
}

/** The settings of a contract, with its address, its owner and a warning for everyone else. */
const OwnerCard: React.FC<{
  title: string
  address: string
  owner: string
  canManage: boolean
  children: React.ReactNode
}> = ({ title, address, owner, canManage, children }) => {
  const { t } = useTranslation()
  return (
    <Card mb="24px">
      <CardBody>
        <Flex justifyContent="space-between" alignItems="center" flexWrap="wrap" style={{ gap: '8px' }}>
          <Heading scale="md">{title}</Heading>
          <LinkExternal href={getBscScanLink(address, 'address')}>{shortAddress(address)}</LinkExternal>
        </Flex>
        <Text color="textSubtle" mb="8px">
          {t('Owner')}: {owner}
        </Text>
        {!canManage && (
          <Message variant="warning" mb="8px">
            <Text>{t('Connect with the owner wallet to change these settings.')}</Text>
          </Message>
        )}
        {children}
      </CardBody>
    </Card>
  )
}

export default OwnerCard
