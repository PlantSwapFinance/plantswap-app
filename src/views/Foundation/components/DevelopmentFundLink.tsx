import React from 'react'
import { Button, Card, CardBody, Flex, Heading, Text } from '@plantswap/uikit'
import { Link as RouterLink } from 'react-router-dom'
import { useTranslation } from 'contexts/Localization'

const DevelopmentFundLink: React.FC = () => {
  const { t } = useTranslation()

  return (
    <Card mt="32px">
      <CardBody>
        <Flex flexDirection={['column', null, null, 'row']} alignItems={['flex-start', null, null, 'center']}>
          <Flex flexDirection="column" flex="1" mr={[null, null, null, '24px']} mb={['16px', null, null, '0']}>
            <Heading as="h2" scale="md" mb="8px">
              {t('Where the fees go')}
            </Heading>
            <Text color="textSubtle">
              {t(
                'Part of the farming fees goes to the Development Fund: 45% plants trees, 45% is burned, 10% is treasury.',
              )}
            </Text>
          </Flex>
          <Button as={RouterLink} to="/developmentfund" variant="secondary">
            {t('Read the Development Fund')}
          </Button>
        </Flex>
      </CardBody>
    </Card>
  )
}

export default DevelopmentFundLink
