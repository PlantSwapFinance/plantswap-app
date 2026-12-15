import React from 'react'
import ReactPlayer from 'react-player'
import { Link as RouterLink } from 'react-router-dom'
import Page from 'components/Layout/Page'
import PageHeader from 'components/PageHeader'
import { Heading, Flex, Text, Link, EndPage } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import Divider from './components/Divider'

const NETWORK_SETTINGS = [
  ['Network name', 'BNB Smart Chain'],
  ['RPC URL', 'https://bsc-dataseed.binance.org'],
  ['Chain ID', '56'],
  ['Currency symbol', 'BNB'],
  ['Block explorer', 'https://bscscan.com'],
]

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
            <Heading scale="lg" color="text">
              {t('Learn how to connect your wallet to Plantswap')}
              <br />
            </Heading>
          </Flex>
          <Flex flex="1" height="fit-content" justifyContent="center" alignItems="center" mt={['24px', null, '0']}>
            <img src="/images/roadmap.svg" alt="Gardens" width={600} height={315} loading="lazy" decoding="async" />
          </Flex>
        </Flex>
      </PageHeader>

      <Page>
        <Heading as="h2" size="xl" mb="14px">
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
            <ul style={{ paddingLeft: '20px', marginBottom: '8px' }}>
              {NETWORK_SETTINGS.map(([label, value]) => (
                <li key={label}>
                  <Text>
                    {t(label)}: <strong>{value}</strong>
                  </Text>
                </li>
              ))}
            </ul>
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
          style={{
            padding: 0,
            paddingTop: 0,
            left: 0,
            zIndex: -1,
            maxHeight: '100%',
            maxWidth: '100%',
            objectFit: 'cover',
            objectPosition: 'center',
          }}
        />
        <Divider />

        <Heading as="h2" size="xl" mb="14px">
          {t('Swap tokens')}
        </Heading>
        <Text mb="16px">
          {t('Trade tokens on the Swap page. Check the rate and fees, then confirm the transaction in your wallet.')}{' '}
          <Link as={RouterLink} to="/swap">
            {t('Go to Swap')}
          </Link>
        </Text>
        <Divider />

        <Heading as="h2" size="xl" mb="14px">
          {t('Stake and farm PLANT')}
        </Heading>
        <Text mb="16px">
          {t(
            'Stake PLANT in pools and provide liquidity in farms to earn rewards. Rewards and APR are shown on each card.',
          )}
        </Text>
        <Flex flexDirection="column" mb="16px">
          <Link as={RouterLink} to="/pools" mb="8px">
            {t('Go to Pools')}
          </Link>
          <Link as={RouterLink} to="/farms">
            {t('Go to Farms')}
          </Link>
        </Flex>
        <Divider />

        <Heading as="h2" size="xl" mb="14px">
          {t('Vote on governance')}
        </Heading>
        <Text mb="16px">
          {t('Proposals are listed on the Vote page. Voting happens on Snapshot, so you need PLANT in your wallet.')}{' '}
          <Link as={RouterLink} to="/vote">
            {t('Go to Vote')}
          </Link>
        </Text>
        <Divider />

        <Heading as="h2" size="xl" mb="14px">
          {t('Contracts and developer resources')}
        </Heading>
        <Text mb="16px">{t('PlantSwap publishes its contract sources and code so you can check how it works.')}</Text>
        <Flex flexDirection="column" mb="16px">
          <Link external href="https://github.com/PlantSwapFinance/plantswapfinance-contracts" mb="8px">
            {t('Smart contracts on GitHub')}
          </Link>
          <Link external href="https://github.com/PlantSwapFinance" mb="8px">
            {t('All PlantSwap repositories on GitHub')}
          </Link>
          <Link external href="https://docs.plantswap.finance/">
            {t('Docs site')}
          </Link>
        </Flex>
        <Divider />

        <Heading as="h2" size="xl" mb="14px">
          {t('Need help?')}
        </Heading>
        <Text mb="16px">
          {t('If a step here does not work for you, send us a message and we will help.')}{' '}
          <Link as={RouterLink} to="/contact-us">
            {t('Contact us')}
          </Link>
        </Text>
        <EndPage />
      </Page>
    </>
  )
}

export default Documentation
