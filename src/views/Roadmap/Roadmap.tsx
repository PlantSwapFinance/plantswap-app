import React from 'react'
import { Helmet } from 'react-helmet-async'
import styled from 'styled-components'
import { Link as RouterLink } from 'react-router-dom'
import Page from 'components/Layout/Page'
import PageHeader from 'components/PageHeader'
import { Heading, Text, Flex, Button, EndPage } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import { SITE_URL } from 'config/constants/meta'
import { ROADMAP_INTRO, ROADMAP_LAST_MODIFIED, ROADMAP_NEXT, ROADMAP_SHIPPED } from 'config/constants/roadmap'

const MilestoneList = styled.ul`
  list-style: none;
  margin: 0 0 40px;
  padding: 0;

  li {
    padding: 12px 0 12px 24px;
    position: relative;
    border-bottom: 1px solid ${({ theme }) => theme.colors.inputSecondary};
  }

  li::before {
    content: '';
    position: absolute;
    left: 0;
    top: 20px;
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: ${({ theme }) => theme.colors.primary};
  }
`

const Roadmap = () => {
  const { t } = useTranslation()

  return (
    <>
      <PageHeader>
        <Flex justifyContent="space-between" flexDirection={['column', null, null, 'row']}>
          <Flex flex="1" flexDirection="column" mr={['8px', 0]}>
            <Heading as="h1" scale="xxl" color="secondary" mb="24px">
              {t('Roadmap')}
            </Heading>
            <Heading scale="lg" color="text">
              {t(ROADMAP_INTRO)}
            </Heading>
          </Flex>
          <Flex flex="1" height="fit-content" justifyContent="center" alignItems="center" mt={['24px', null, '0']}>
            <img
              src="/images/roadmap.svg"
              alt="PlantSwap roadmap: past milestones and what is next for $PLANT"
              width={600}
              height={315}
              loading="lazy"
              decoding="async"
            />
          </Flex>
        </Flex>
      </PageHeader>
      <Page>
        <Heading as="h2" size="lg" mb="16px">
          {t('Shipped')}
        </Heading>
        <MilestoneList>
          {ROADMAP_SHIPPED.map((item) => (
            <li key={item}>
              <Text>{t(item)}</Text>
            </li>
          ))}
        </MilestoneList>

        <Heading as="h2" size="lg" mb="16px">
          {t('Up next')}
        </Heading>
        <MilestoneList>
          {ROADMAP_NEXT.map((item) => (
            <li key={item}>
              <Text>{t(item)}</Text>
            </li>
          ))}
        </MilestoneList>

        <Flex flexWrap="wrap" style={{ gap: '8px' }} mb="40px">
          <Button as={RouterLink} to="/foundation">
            {t('Suggest a feature')}
          </Button>
          <Button as={RouterLink} to="/contact-us" variant="secondary">
            {t('Contact us')}
          </Button>
        </Flex>

        <Helmet>
          <script className="article-schema" type="application/ld+json">
            {JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'Article',
              headline: 'PlantSwap roadmap: past milestones and what is next for $PLANT',
              datePublished: '2021-04-01',
              dateModified: ROADMAP_LAST_MODIFIED,
              author: { '@type': 'Organization', name: 'PlantSwap', url: SITE_URL },
              image: `${SITE_URL}/images/roadmap.svg`,
              mainEntityOfPage: `${SITE_URL}/roadmap`,
            })}
          </script>
        </Helmet>

        <EndPage />
      </Page>
    </>
  )
}

export default Roadmap
