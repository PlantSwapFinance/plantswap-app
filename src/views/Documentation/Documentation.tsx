import React from 'react'
import ReactPlayer from 'react-player'
import styled from 'styled-components'
import { Link as RouterLink } from 'react-router-dom'
import Page from 'components/Layout/Page'
import PageHeader from 'components/PageHeader'
import { Heading, Flex, Text, Link, Button, EndPage } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'

const NETWORK_SETTINGS = [
  ['Network name', 'BNB Smart Chain'],
  ['RPC URL', 'https://bsc-dataseed.binance.org'],
  ['Chain ID', '56'],
  ['Currency symbol', 'BNB'],
  ['Block explorer', 'https://bscscan.com'],
]

const SECTIONS = [
  { id: 'connect-wallet', label: 'Connect your wallet' },
  { id: 'swap', label: 'Swap tokens' },
  { id: 'stake-and-farm', label: 'Stake and farm' },
  { id: 'vote', label: 'Vote' },
  { id: 'developers', label: 'Developers' },
  { id: 'help', label: 'Get help' },
]

const Section = styled.section`
  margin-bottom: 48px;
  scroll-margin-top: 96px;
`

const SettingsTable = styled.dl`
  display: grid;
  grid-template-columns: max-content 1fr;
  grid-gap: 8px 24px;
  margin: 0 0 16px;
  padding: 16px;
  border-radius: 16px;
  background: ${({ theme }) => theme.colors.input};

  dt {
    color: ${({ theme }) => theme.colors.textSubtle};
  }

  dd {
    margin: 0;
    word-break: break-all;
    font-weight: 600;
  }
`

const ButtonRow = styled(Flex)`
  flex-wrap: wrap;
  gap: 8px;
`

const Documentation = () => {
  const { t } = useTranslation()

  return (
    <>
      <PageHeader>
        <Flex justifyContent="space-between" flexDirection={['column', null, null, 'row']}>
          <Flex flex="1" flexDirection="column" mr={['8px', 0]}>
            <Heading as="h1" scale="xxl" color="secondary" mb="24px">
              {t('Documentation')}
            </Heading>
            <Heading scale="lg" color="text" mb="24px">
              {t('Set up your wallet on BNB Smart Chain, then swap, stake, farm and vote.')}
            </Heading>
            <ButtonRow>
              {SECTIONS.map((section) => (
                <Button key={section.id} as="a" href={`#${section.id}`} variant="secondary" scale="sm">
                  {t(section.label)}
                </Button>
              ))}
            </ButtonRow>
          </Flex>
          <Flex flex="1" height="fit-content" justifyContent="center" alignItems="center" mt={['24px', null, '0']}>
            <img
              src="/images/roadmap.svg"
              alt={t('PlantSwap documentation overview')}
              width={600}
              height={315}
              loading="lazy"
              decoding="async"
            />
          </Flex>
        </Flex>
      </PageHeader>

      <Page>
        <Section id="connect-wallet">
          <Heading as="h2" size="xl" mb="16px">
            {t('Connect your wallet')}
          </Heading>
          <Text mb="16px">
            {t('PlantSwap runs on BNB Smart Chain (BSC). Use a wallet that supports BSC, such as MetaMask.')}
          </Text>
          <ol style={{ paddingLeft: '20px', marginBottom: '16px' }}>
            <li>
              <Text>
                {t('Install MetaMask from')}{' '}
                <Link external href="https://metamask.io/download/">
                  metamask.io
                </Link>
                .
              </Text>
            </li>
            <li>
              <Text mb="8px">{t('Add the BNB Smart Chain network with these settings:')}</Text>
              <SettingsTable>
                {NETWORK_SETTINGS.map(([label, value]) => (
                  <React.Fragment key={label}>
                    <dt>{t(label)}</dt>
                    <dd>{value}</dd>
                  </React.Fragment>
                ))}
              </SettingsTable>
            </li>
            <li>
              <Text>{t('Switch MetaMask to BNB Smart Chain, then connect your wallet on PlantSwap.')}</Text>
            </li>
          </ol>
          <ReactPlayer
            url="https://www.youtube.com/watch?v=HVH6wpaHcDI"
            preload="auto"
            width="100%"
            height="500px"
            style={{ maxWidth: '100%' }}
          />
        </Section>

        <Section id="swap">
          <Heading as="h2" size="xl" mb="16px">
            {t('Swap tokens')}
          </Heading>
          <Text mb="16px">
            {t('Trade tokens on the Swap page. Check the rate and fees, then confirm the transaction in your wallet.')}
          </Text>
          <Button as={RouterLink} to="/swap">
            {t('Go to Swap')}
          </Button>
        </Section>

        <Section id="stake-and-farm">
          <Heading as="h2" size="xl" mb="16px">
            {t('Stake and farm PLANT')}
          </Heading>
          <Text mb="16px">
            {t(
              'Stake PLANT in pools and provide liquidity in farms to earn rewards. Rewards and APR are shown on each card.',
            )}
          </Text>
          <ButtonRow>
            <Button as={RouterLink} to="/pools">
              {t('Go to Pools')}
            </Button>
            <Button as={RouterLink} to="/farms" variant="secondary">
              {t('Go to Farms')}
            </Button>
          </ButtonRow>
        </Section>

        <Section id="vote">
          <Heading as="h2" size="xl" mb="16px">
            {t('Vote on governance')}
          </Heading>
          <Text mb="16px">
            {t('Proposals are listed on the Vote page. Voting happens on Snapshot, so you need PLANT in your wallet.')}
          </Text>
          <Button as={RouterLink} to="/vote">
            {t('Go to Vote')}
          </Button>
        </Section>

        <Section id="developers">
          <Heading as="h2" size="xl" mb="16px">
            {t('Contracts and developer resources')}
          </Heading>
          <Text mb="16px">{t('PlantSwap publishes its contract sources and code so you can check how it works.')}</Text>
          <ButtonRow>
            <Button
              as="a"
              href="https://github.com/PlantSwapFinance/plantswapfinance-contracts"
              target="_blank"
              rel="noreferrer noopener"
              variant="secondary"
            >
              {t('Smart contracts on GitHub')}
            </Button>
            <Button
              as="a"
              href="https://github.com/PlantSwapFinance"
              target="_blank"
              rel="noreferrer noopener"
              variant="secondary"
            >
              {t('All PlantSwap repositories')}
            </Button>
            <Button
              as="a"
              href="https://docs.plantswap.finance/"
              target="_blank"
              rel="noreferrer noopener"
              variant="secondary"
            >
              {t('Docs site')}
            </Button>
          </ButtonRow>
        </Section>

        <Section id="help">
          <Heading as="h2" size="xl" mb="16px">
            {t('Need help?')}
          </Heading>
          <Text mb="16px">{t('If a step here does not work for you, send us a message and we will help.')}</Text>
          <Button as={RouterLink} to="/contact-us">
            {t('Contact us')}
          </Button>
        </Section>
        <EndPage />
      </Page>
    </>
  )
}

export default Documentation
