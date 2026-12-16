import React from 'react'
import Page from 'components/Layout/Page'
import PageHeader from 'components/PageHeader'
import { Heading, Text, Flex, Button, Card, CardBody, Link, EndPage } from '@plantswap/uikit'
import styled from 'styled-components'
import { Link as RouterLink } from 'react-router-dom'
import { useTranslation } from 'contexts/Localization'
import donations from 'config/constants/donations'
import BurnLog from './components/BurnLog'

const SPLIT = [
  { share: '45%', icon: '🌲', label: 'Plant trees' },
  { share: '45%', icon: '🔥', label: 'Burned to lower the total supply' },
  { share: '10%', icon: '💸', label: 'Treasury for operating expenses' },
]

const SplitGrid = styled.div`
  display: grid;
  grid-gap: 16px;
  grid-template-columns: 1fr;

  ${({ theme }) => theme.mediaQueries.md} {
    grid-template-columns: repeat(3, 1fr);
  }
`

const Section = styled.section`
  margin-bottom: 48px;
`

const DonationList = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;

  li {
    padding: 8px 0;
    border-bottom: 1px solid ${({ theme }) => theme.colors.inputSecondary};
  }
`

const DevelopmentFund = () => {
  const { t } = useTranslation()

  return (
    <>
      <PageHeader>
        <Flex flexDirection="column">
          <Heading as="h1" scale="xxl" color="secondary" mb="16px">
            {t('Development Fund')}
          </Heading>
          <Heading scale="lg" color="text" mb="24px">
            {t('Part of the farming fees plants trees and funds environmental non-profits.')}
          </Heading>
          <Flex flexWrap="wrap" style={{ gap: '8px' }}>
            <Button as={RouterLink} to="/developmentFund/split">
              {t('See the fund wallets')}
            </Button>
            <Button as={RouterLink} to="/foundation" variant="secondary">
              {t('Suggest a non-profit')}
            </Button>
          </Flex>
        </Flex>
      </PageHeader>

      <Page>
        <Section>
          <Heading as="h2" size="lg" mb="16px">
            {t('How fees are split')}
          </Heading>
          <SplitGrid>
            {SPLIT.map((item) => (
              <Card key={item.label}>
                <CardBody>
                  <Heading scale="xxl" color="secondary">
                    {item.share}
                  </Heading>
                  <Text>
                    {item.icon} {t(item.label)}
                  </Text>
                </CardBody>
              </Card>
            ))}
          </SplitGrid>
          <Text color="textSubtle" mt="16px">
            {t(
              'Some pools charge deposit fees, and some Master Gardener transactions create PLANT that is sent to the Development Fund address. Balances are public on the fund wallets page.',
            )}
          </Text>
        </Section>

        <Section>
          <Heading as="h2" size="lg" mb="16px">
            {t('Burn log')}
          </Heading>
          <Text color="textSubtle" mb="16px">
            {t('Every PLANT burned by the Development Fund split, read from the chain.')}
          </Text>
          <BurnLog />
        </Section>

        <Section>
          <Heading as="h2" size="lg" mb="16px">
            {t('Non-profits it supports')}
          </Heading>
          <Card>
            <CardBody>
              <Heading as="h3" scale="md" mb="8px">
                The Rainforest Foundation
              </Heading>
              <Text color="textSubtle">
                {t(
                  'A charitable foundation founded in 1987 that draws attention to rainforests and defends the rights of indigenous peoples living there.',
                )}
              </Text>
            </CardBody>
          </Card>
        </Section>

        <Section>
          <Heading as="h2" size="lg" mb="16px">
            {t('Donations on-chain')}
          </Heading>
          <Text color="textSubtle" mb="16px">
            {t('Donations are sent as the fund grows. Each one can be checked on the block explorer.')}
          </Text>
          <DonationList>
            {donations.map((donation) => (
              <li key={donation.txUrl}>
                <Link external href={donation.txUrl}>
                  {donation.amountUsd} USD · {donation.recipient}
                </Link>
              </li>
            ))}
          </DonationList>
        </Section>

        <Section>
          <Text mb="16px">{t('Want to suggest a non-profit or vote on the next donation?')}</Text>
          <Button as={RouterLink} to="/foundation">
            {t('Go to the Foundation')}
          </Button>
        </Section>
        <EndPage />
      </Page>
    </>
  )
}

export default DevelopmentFund
