import type { ContentImage, PageContent } from './types'

/** Locales with a translation of the long-form content, in public/locales/content. Others read it in English. */
export const CONTENT_LOCALES = ['fr-FR', 'es-ES', 'zh-CN']

/** English text, with {0}, {1}… for its figures, to its translation. */
export type ContentCatalog = Record<string, string>

type Translate = (text: string) => string

const MONTHS = 'January|February|March|April|May|June|July|August|September|October|November|December'

/**
 * What changes with the on-chain snapshot, or must never be retyped by a translator: code, link targets and
 * addresses that hold a digit, dates, and numbers. They leave the text before it is looked up, so a new
 * figure does not lose the translation.
 */
const VARIABLE = new RegExp(
  [
    '`[^`]*\\d[^`]*`',
    '(?<=\\]\\()[^)\\s]*\\d[^)\\s]*(?=\\))',
    'https?://\\S*\\d\\S*',
    '\\b0x[0-9a-fA-F]+',
    `\\b(?:${MONTHS}) \\d{1,2}, \\d{4}`,
    '(?<![\\w.-])\\d+(?:,\\d{3})*(?:\\.\\d+)?(?!\\w*-\\w)',
  ].join('|'),
  'g',
)

const DATE = new RegExp(`^(?:${MONTHS}) \\d{1,2}, \\d{4}$`)
const NUMBER = /^\d[\d,]*(?:\.\d+)?$/
const LETTERS = /[A-Za-z]{2}/
const LINE_START = /^\s*(?:(?:[-*>]|\d+\.|#+)\s+)?/

const localizeVariable = (value: string, locale: string): string => {
  if (DATE.test(value)) {
    return new Date(`${value} UTC`).toLocaleDateString(locale, { dateStyle: 'long', timeZone: 'UTC' })
  }
  // A whole number without separators can be a year or an ID, so it stays as it is.
  if (NUMBER.test(value) && /[.,]/.test(value)) {
    const decimals = value.split('.')[1]?.length ?? 0
    return Number(value.replace(/,/g, '')).toLocaleString(locale, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })
  }
  return value
}

/** Splits a text without line breaks into its catalog key and the variables of that key. */
export const toCatalogKey = (text: string): { key: string; variables: string[] } => {
  const variables: string[] = []
  const key = text.replace(VARIABLE, (value) => `{${variables.push(value) - 1}}`)
  return { key, variables }
}

const localizeSegment = (text: string, catalog: ContentCatalog, locale: string): string => {
  const { key, variables } = toCatalogKey(text)
  // A sentence without a translation stays English as a whole, figures included.
  if (LETTERS.test(key) && !Object.hasOwn(catalog, key)) return text
  return (catalog[key] ?? key).replace(/\{(\d+)\}/g, (_, index) => localizeVariable(variables[index], locale))
}

/** Calls `translate` with each paragraph, list item and table cell of a Markdown text. Code blocks are left alone. */
const mapMarkdown = (markdown: string, translate: Translate): string =>
  markdown
    .split(/(```[\s\S]*?```)/)
    .map((block) =>
      block.startsWith('```')
        ? block
        : block
            .split('\n')
            .map((line) => {
              if (/^\|[\s|:-]+\|$/.test(line)) return line
              if (line.startsWith('| ')) return `| ${line.slice(2, -2).split(' | ').map(translate).join(' | ')} |`
              const start = LINE_START.exec(line)?.[0] ?? ''
              const text = line.slice(start.length)
              return text ? start + translate(text) : line
            })
            .join('\n'),
    )
    .join('')

const mapImage = (image: ContentImage, translate: Translate): ContentImage => ({
  ...image,
  alt: translate(image.alt),
  caption: translate(image.caption),
})

/** Rebuilds a page with every text a reader sees passed through `translate`. */
const mapContent = <Content extends PageContent & { heading?: string }>(
  content: Content,
  translate: Translate,
): Content => {
  const translateMarkdown = (text: string) => mapMarkdown(text, translate)
  const { heading, intro, steps, sections, terms, faq } = content

  return {
    ...content,
    ...(heading && { heading: translate(heading) }),
    intro: translateMarkdown(intro),
    steps: steps && {
      heading: translate(steps.heading),
      items: steps.items.map(({ name, text }) => ({ name: translate(name), text: translateMarkdown(text) })),
    },
    sections: sections.map((section) => ({
      ...section,
      heading: translate(section.heading),
      body: translateMarkdown(section.body),
      ...(section.image && { image: mapImage(section.image, translate) }),
    })),
    terms: terms?.map((term) => ({
      ...term,
      term: translate(term.term),
      definition: translateMarkdown(term.definition),
    })),
    faq: faq?.map(({ question, answer }) => ({ question: translate(question), answer: translateMarkdown(answer) })),
  }
}

export const localizeContent = <Content extends PageContent>(
  content: Content,
  catalog: ContentCatalog,
  locale: string,
): Content => mapContent(content, (text) => localizeSegment(text, catalog, locale))

/** Every key a catalog needs to translate a page completely. */
export const getCatalogKeys = (content: PageContent): string[] => {
  const keys = new Set<string>()
  mapContent(content, (text) => {
    const { key } = toCatalogKey(text)
    if (LETTERS.test(key)) keys.add(key)
    return text
  })
  return [...keys]
}
