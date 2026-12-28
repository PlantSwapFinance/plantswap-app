import React from 'react'
import ReactPlayer from 'react-player'
import styled from 'styled-components'
import { Link as RouterLink } from 'react-router-dom'
import Page from 'components/Layout/Page'
import PageHeader from 'components/PageHeader'
import { Heading, Flex, Text, Button, EndPage } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'

import { CONTENT_GROUPS, CONTENT_ROUTES, DOCS_GUIDES } from 'config/content/registry'
import useScrollToHash from 'hooks/useScrollToHash'
import {
  DOCUMENTATION_INTRO,
  DOCUMENTATION_SECTIONS,
  DOCUMENTATION_TITLE,
  NETWORK_SETTINGS,
  NETWORK_SETUP,
} from 'config/constants/documentation'
import localizeDocsUrl from 'utils/localizeDocsUrl'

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

const GuideList = styled.ul`
  display: grid;
  grid-gap: 16px 32px;
  margin: 0;
  padding: 0;
  list-style: none;

  ${({ theme }) => theme.mediaQueries.md} {
    grid-template-columns: repeat(2, 1fr);
  }

  a {
    color: ${({ theme }) => theme.colors.textSubtle};
    font-weight: 600;
  }
`

const ButtonRow = styled(Flex)`
  flex-wrap: wrap;
  gap: 8px;
`

const Documentation = () => {
  const { t, currentLanguage } = useTranslation()
  useScrollToHash()

  return (
    <>
      <PageHeader wide="half">
        <Flex justifyContent="space-between" flexDirection={['column', null, null, 'row']}>
          <Flex flex="1" flexDirection="column" mr={['8px', 0]}>
            <Heading as="h1" scale="xxl" color="secondary" mb="24px">
              {t(DOCUMENTATION_TITLE)}
            </Heading>
            <Heading scale="lg" color="text" mb="24px">
              {t(DOCUMENTATION_INTRO)}
            </Heading>
            <ButtonRow>
              {DOCUMENTATION_SECTIONS.map((section) => (
                <Button key={section.id} as="a" href={`#${section.id}`} variant="secondary" scale="sm">
                  {t(section.title)}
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
        {DOCUMENTATION_SECTIONS.map(({ id, title, answer, links }) => (
          <Section id={id} key={id}>
            <Heading as="h2" size="xl" mb="16px">
              {t(title)}
            </Heading>
            <Text mb="16px">{t(answer)}</Text>
            {id === 'connect-wallet' && (
              <>
                <Text mb="8px">{t(NETWORK_SETUP)}</Text>
                <SettingsTable>
                  {NETWORK_SETTINGS.map(([label, value]) => (
                    <React.Fragment key={label}>
                      <dt>{t(label)}</dt>
                      <dd>{value}</dd>
                    </React.Fragment>
                  ))}
                </SettingsTable>
              </>
            )}
            <ButtonRow style={{ marginBottom: '16px' }}>
              {links.map(({ label, href }, index) =>
                href.startsWith('/') ? (
                  <Button key={href} as={RouterLink} to={href} variant={index === 0 ? 'primary' : 'secondary'}>
                    {t(label)}
                  </Button>
                ) : (
                  <Button
                    key={href}
                    as="a"
                    href={localizeDocsUrl(href, currentLanguage.locale)}
                    target="_blank"
                    rel="noreferrer noopener"
                    variant={index === 0 ? 'primary' : 'secondary'}
                  >
                    {t(label)}
                  </Button>
                ),
              )}
            </ButtonRow>
            {id === 'connect-wallet' && (
              <ReactPlayer
                src="https://www.youtube.com/watch?v=HVH6wpaHcDI"
                preload="auto"
                width="100%"
                height="500px"
                style={{ maxWidth: '100%' }}
              />
            )}
          </Section>
        ))}
        <Section id="guides">
          <Heading as="h2" size="xl" mb="16px">
            {t('Guides')}
          </Heading>
          <GuideList>
            {DOCS_GUIDES.map(({ path, name, description }) => (
              <li key={path}>
                <a href={localizeDocsUrl(path, currentLanguage.locale)} target="_blank" rel="noreferrer noopener">
                  {t(name)}
                </a>
                <Text fontSize="14px" color="textSubtle">
                  {t(description)}
                </Text>
              </li>
            ))}
          </GuideList>
        </Section>
        {CONTENT_GROUPS.map(({ id, group, heading }) => (
          <Section id={id} key={id}>
            <Heading as="h2" size="xl" mb="16px">
              {t(heading)}
            </Heading>
            <GuideList>
              {CONTENT_ROUTES.filter((route) => route.group === group).map(({ path, name, description }) => (
                <li key={path}>
                  <RouterLink to={path}>{t(name)}</RouterLink>
                  <Text fontSize="14px" color="textSubtle">
                    {t(description)}
                  </Text>
                </li>
              ))}
            </GuideList>
          </Section>
        ))}
        <EndPage />
      </Page>
    </>
  )
}

export default Documentation
