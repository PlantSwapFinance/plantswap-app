import Page from 'components/Layout/Page'
import Divider from 'components/Divider'
import PageHeader from 'components/PageHeader'
import { Heading, Text, Flex, EndPage } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import { PROJECT_FAQ } from 'config/constants/faq'
import localizeDocsUrl from 'utils/localizeDocsUrl'

const Project = () => {
  const { t, currentLanguage } = useTranslation()

  return (
    <>
      <PageHeader wide="half">
        <Flex justifyContent="space-between" flexDirection={['column', null, null, 'row']}>
          <Flex flex="1" flexDirection="column" mr={['8px', 0]}>
            <Heading as="h1" scale="xxl" color="secondary" mb="24px">
              {t('About PlantSwap')}
            </Heading>
            <Heading scale="lg" color="text">
              {t(PROJECT_FAQ[0].answer)}
            </Heading>
          </Flex>
          <Flex flex="1" height="fit-content" justifyContent="center" alignItems="center" mt={['24px', null, '0']}>
            <img src="/images/project.svg" alt="" width={600} height={315} loading="lazy" decoding="async" />
          </Flex>
        </Flex>
      </PageHeader>
      <Page>
        <Heading as="h2" size="xl" mb="14px">
          {t('Frequently asked questions')}
        </Heading>
        {PROJECT_FAQ.map(({ id, question, answer, link }) => (
          <section id={id} key={id}>
            <Heading as="h3" size="lg" mb="8px">
              {t(question)}
            </Heading>
            <Text mb="8px">{t(answer)}</Text>
            <Text mb="24px">
              <a href={localizeDocsUrl(link.href, currentLanguage.locale)}>{t(link.label)}</a>
            </Text>
          </section>
        ))}
        <Text mb="24px">
          {t('See shipped milestones and upcoming work on the')} <a href="/roadmap">{t('PlantSwap roadmap')}</a>.
        </Text>
        <Divider />
        <EndPage />
      </Page>
    </>
  )
}

export default Project
