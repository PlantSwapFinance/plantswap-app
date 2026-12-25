import type { ContentRoute, PageContent } from './types'

const SITE_URL = 'https://plantswap.finance'

type Schema = Record<string, unknown>

/** Markdown to plain text, for JSON-LD values. */
export const toPlainText = (markdown: string): string =>
  markdown
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()

/**
 * JSON-LD that depends on the text of a page: steps, questions, terms and tools.
 * WebPage and BreadcrumbList come from getPageSchemas in config/constants/meta.
 */
export const getContentSchemas = (content: PageContent, url: string, route?: ContentRoute): Schema[] => {
  const base = { '@context': 'https://schema.org', inLanguage: 'en' }
  const schemas: Schema[] = []

  content.sections.forEach(({ image }) => {
    if (!image) return
    schemas.push({
      ...base,
      '@type': 'ImageObject',
      '@id': `${SITE_URL}${image.src}`,
      contentUrl: `${SITE_URL}${image.src}`,
      name: image.caption,
      description: image.alt,
      width: image.width,
      height: image.height,
      creditText: 'PlantSwap',
    })
  })
  if (content.steps) {
    schemas.push({
      ...base,
      '@type': 'HowTo',
      '@id': `${url}#howto`,
      name: route?.heading ?? content.steps.heading,
      description: toPlainText(content.intro),
      step: content.steps.items.map(({ name, text }, index) => ({
        '@type': 'HowToStep',
        position: index + 1,
        name,
        text: toPlainText(text),
        url: `${url}#step-${index + 1}`,
      })),
    })
  }
  if (content.terms) {
    schemas.push({
      ...base,
      '@type': 'DefinedTermSet',
      '@id': `${url}#terms`,
      name: route?.heading,
      url,
      hasDefinedTerm: content.terms.map(({ id, term, definition }) => ({
        '@type': 'DefinedTerm',
        '@id': `${url}#${id}`,
        name: term,
        description: toPlainText(definition),
        url: `${url}#${id}`,
      })),
    })
  }
  if (content.tool) {
    schemas.push({
      ...base,
      '@type': 'WebApplication',
      '@id': `${url}#app`,
      name: route?.heading,
      description: route?.description,
      url,
      applicationCategory: 'FinanceApplication',
      operatingSystem: 'Any',
      browserRequirements: 'Requires JavaScript',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    })
  }
  if (content.faq?.length) {
    schemas.push({
      ...base,
      '@type': 'FAQPage',
      '@id': `${url}#faq`,
      mainEntity: content.faq.map(({ question, answer }) => ({
        '@type': 'Question',
        name: question,
        acceptedAnswer: { '@type': 'Answer', text: toPlainText(answer) },
      })),
    })
  }
  return schemas
}
