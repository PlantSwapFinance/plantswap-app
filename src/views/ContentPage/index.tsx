import React from 'react'
import { Link as RouterLink, useLocation } from 'react-router-dom'
import styled from 'styled-components'
import { Button, EndPage, Flex, Heading, Text } from '@plantswap/uikit'
import Page from 'components/Layout/Page'
import PageHeader from 'components/PageHeader'
import ContentMarkdown from 'components/Content/ContentMarkdown'
import ContentSections from 'components/Content/ContentSections'
import { getIndexableRoute } from 'config/constants/meta'
import { getPageContent } from 'config/content'
import { getContentRoute } from 'config/content/registry'
import type { ContentTool } from 'config/content/types'
import { useTranslation } from 'contexts/Localization'
import useScrollToHash from 'hooks/useScrollToHash'
import NotFound from 'views/NotFound'
import AprToApyCalculator from './components/AprToApyCalculator'
import GasFeeCalculator from './components/GasFeeCalculator'
import ImpermanentLossCalculator from './components/ImpermanentLossCalculator'
import PriceImpactCalculator from './components/PriceImpactCalculator'
import YieldFarmingCalculator from './components/YieldFarmingCalculator'
import useLocalizedContent from 'hooks/useLocalizedContent'
import formatPartialDate from 'utils/formatPartialDate'

const TOOLS: Record<ContentTool, React.FC> = {
  'impermanent-loss': ImpermanentLossCalculator,
  'apr-to-apy': AprToApyCalculator,
  'price-impact': PriceImpactCalculator,
  'yield-farming': YieldFarmingCalculator,
  'gas-fee': GasFeeCalculator,
}

const Trail = styled(Flex)`
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px;
  color: ${({ theme }) => theme.colors.textSubtle};

  a {
    color: inherit;
  }
`

const Intro = styled.div`
  max-width: 800px;
  font-size: 18px;
`

const ContentPage: React.FC = () => {
  const { t, currentLanguage } = useTranslation()
  const { pathname } = useLocation()
  const path = getIndexableRoute(pathname)?.path
  const route = getContentRoute(path)
  const source = getPageContent(path)
  const content = useLocalizedContent(source)
  useScrollToHash(true)

  if (!route || !content) return <NotFound />

  const { intro, tool, sections } = content
  const Tool = tool && TOOLS[tool]

  return (
    <>
      <PageHeader wide="full">
        <Trail as="nav" aria-label={t('Breadcrumb')}>
          <RouterLink to="/">{t('Home')}</RouterLink>
          <span aria-hidden="true">/</span>
          <RouterLink to="/documentation">{t('Documentation')}</RouterLink>
        </Trail>
        <Heading as="h1" scale="xxl" color="secondary" mb="16px">
          {t(route.heading)}
        </Heading>
        <Intro>
          <ContentMarkdown>{intro}</ContentMarkdown>
        </Intro>
        <Text color="textSubtle" fontSize="14px" mb="16px">
          {t('Updated')}{' '}
          <time dateTime={route.updated}>{formatPartialDate(route.updated, currentLanguage.locale)}</time>
        </Text>
        {sections.length > 2 && (
          <Flex as="nav" flexWrap="wrap" style={{ gap: '8px' }} aria-label={t('On this page')}>
            {sections.map(({ id, heading }) => (
              <Button key={id} as="a" href={`#${id}`} variant="secondary" scale="sm">
                {heading}
              </Button>
            ))}
          </Flex>
        )}
      </PageHeader>
      <Page>
        {Tool && <Tool />}
        <ContentSections content={source} route={route} />
        <EndPage />
      </Page>
    </>
  )
}

export default ContentPage
