import React from 'react'
import { Helmet } from 'react-helmet-async'
import styled from 'styled-components'
import { Heading } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import { getCanonicalUrl, getIndexableRoute } from 'config/constants/meta'
import { getDocsGuide } from 'config/content/registry'
import { getContentSchemas } from 'config/content/schema'
import type { ContentRoute, PageContent } from 'config/content/types'
import ContentMarkdown from './ContentMarkdown'
import useLocalizedContent from 'hooks/useLocalizedContent'

const Section = styled.section`
  margin-bottom: 40px;
  scroll-margin-top: 96px;
`

const Anchor = styled.div`
  scroll-margin-top: 96px;
`

// The charts are drawn on a light background, so the frame stays light in dark mode.
const Figure = styled.figure`
  max-width: 800px;
  margin: 0 0 16px;

  img {
    display: block;
    width: 100%;
    height: auto;
    border-radius: 16px;
  }

  figcaption {
    margin-top: 8px;
    color: ${({ theme }) => theme.colors.textSubtle};
    font-size: 14px;
  }
`

const Steps = styled.ol`
  margin: 0;
  padding-left: 24px;
  color: ${({ theme }) => theme.colors.text};
  list-style: decimal outside;

  > li {
    margin-bottom: 8px;
    list-style: inherit;
    scroll-margin-top: 96px;
  }
`

/** The body shared by the documentation pages and the guides under app pages. scripts/prerender.ts mirrors it. */
const ContentSections: React.FC<{ content: PageContent; route?: ContentRoute }> = ({ content, route }) => {
  const { t } = useTranslation()
  const { path, steps, sections, terms, faq, related } = useLocalizedContent(content)
  const relatedRoutes = related.map((page) => getDocsGuide(page) ?? getIndexableRoute(page)).filter(Boolean)

  return (
    <>
      {/* The canonical page is the English one, so its structured data is too. */}
      <Helmet>
        {getContentSchemas(content, getCanonicalUrl(path), route).map((schema) => (
          <script key={String(schema['@id'])} type="application/ld+json">
            {JSON.stringify(schema)}
          </script>
        ))}
      </Helmet>
      {steps && (
        <Section id="steps">
          <Heading as="h2" scale="lg" mb="16px">
            {steps.heading}
          </Heading>
          <Steps>
            {steps.items.map(({ name, text }, index) => (
              <li key={name} id={`step-${index + 1}`}>
                <Heading as="h3" scale="md" mb="4px">
                  {name}
                </Heading>
                <ContentMarkdown>{text}</ContentMarkdown>
              </li>
            ))}
          </Steps>
        </Section>
      )}
      {sections.map(({ id, heading, body, image }) => (
        <Section id={id} key={id}>
          <Heading as="h2" scale="lg" mb="16px">
            {heading}
          </Heading>
          {image && (
            <Figure>
              <img
                src={image.src}
                alt={image.alt}
                width={image.width}
                height={image.height}
                loading="lazy"
                decoding="async"
              />
              <figcaption>{image.caption}</figcaption>
            </Figure>
          )}
          <ContentMarkdown>{body}</ContentMarkdown>
        </Section>
      ))}
      {terms?.map(({ id, term, definition }) => (
        <Anchor id={id} key={id}>
          <Heading as="h2" scale="md" mb="4px">
            {term}
          </Heading>
          <ContentMarkdown>{definition}</ContentMarkdown>
        </Anchor>
      ))}
      {faq && (
        <Section id="faq">
          <Heading as="h2" scale="lg" mb="16px">
            {t('Common questions')}
          </Heading>
          {faq.map(({ question, answer }) => (
            <div key={question}>
              <Heading as="h3" scale="md" mb="4px">
                {question}
              </Heading>
              <ContentMarkdown>{answer}</ContentMarkdown>
            </div>
          ))}
        </Section>
      )}
      {relatedRoutes.length > 0 && (
        <Section>
          <Heading as="h2" scale="md" mb="8px">
            {t('Related pages')}
          </Heading>
          <ContentMarkdown>
            {relatedRoutes.map((related) => `- [${t(related.name)}](${related.path})`).join('\n')}
          </ContentMarkdown>
        </Section>
      )}
    </>
  )
}

export default ContentSections
