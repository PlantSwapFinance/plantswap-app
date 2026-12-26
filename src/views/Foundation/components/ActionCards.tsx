import React from 'react'
import styled from 'styled-components'
import { Button, Card, CardBody, Flex, Heading, Text } from '@plantswap/uikit'
import { Link as RouterLink } from 'react-router-dom'
import { useTranslation } from 'contexts/Localization'

const Grid = styled.div`
  display: grid;
  grid-gap: 16px;
  grid-template-columns: 1fr;
  margin-top: 32px;

  ${({ theme }) => theme.mediaQueries.md} {
    grid-template-columns: repeat(3, 1fr);
  }
`

const ActionCard = styled(Card)`
  height: 100%;
`

const ActionCards: React.FC = () => {
  const { t } = useTranslation()

  const actions = [
    {
      title: t('Propose a non-profit'),
      body: t(
        'Suggest an ecological non-profit. Gardeners check that it is trustworthy before it can receive donations.',
      ),
      cta: t('Propose a non-profit'),
      to: '/foundation/proposal/create',
    },
    {
      title: t('Donate'),
      body: t('Send BNB or a token to the Development Fund, which pays for tree planting, PLANT burns and expenses.'),
      cta: t('Donate'),
      to: '/foundation/donate',
    },
    {
      title: t('Buy at a fixed price'),
      body: t(
        'The foundation sells the tokens it collects from its share of pool rewards at a fixed price, potentially below market.',
      ),
      cta: t('Buy at fixed price'),
      to: '/foundation/buy',
    },
  ]

  return (
    <Grid>
      {actions.map((action) => (
        <ActionCard key={action.to}>
          <CardBody>
            <Flex flexDirection="column" height="100%">
              <Heading as="h2" scale="md" mb="8px">
                {action.title}
              </Heading>
              <Text color="textSubtle" mb="24px" style={{ flex: 1 }}>
                {action.body}
              </Text>
              <Button as={RouterLink} to={action.to} variant="secondary" width="100%">
                {action.cta}
              </Button>
            </Flex>
          </CardBody>
        </ActionCard>
      ))}
    </Grid>
  )
}

export default ActionCards
