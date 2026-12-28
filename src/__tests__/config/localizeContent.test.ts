import { getPageContent } from 'config/content'
import { APP_GUIDES } from 'config/content/appGuides'
import { getCatalogKeys, localizeContent, toCatalogKey } from 'config/content/localize'
import { CONTENT_ROUTES } from 'config/content/registry'
import type { PageContent } from 'config/content/types'

const page = (body: string): PageContent => ({
  path: '/test',
  intro: 'Intro',
  sections: [{ id: 'a', heading: 'Heading', body }],
  related: [],
})

const getBody = (body: string, catalog: Record<string, string>, locale = 'fr-FR') =>
  localizeContent(page(body), catalog, locale).sections[0].body

describe('toCatalogKey', () => {
  it('takes out figures, dates, addresses and link targets with digits', () => {
    expect(
      toCatalogKey('On December 23, 2026 the fee was 0.25% of 1,250 PLANT ([0xAb12](https://x.y/0xAb12)).'),
    ).toEqual({
      key: 'On {0} the fee was {1}% of {2} PLANT ([{3}]({4})).',
      variables: ['December 23, 2026', '0.25', '1,250', '0xAb12', 'https://x.y/0xAb12'],
    })
  })

  it('leaves names and plain links alone', () => {
    const text = 'BEP-20 tokens on PancakeSwap V2, see [gas fees](/documentation/gas-fees).'
    expect(toCatalogKey(text)).toEqual({ key: text, variables: [] })
  })
})

describe('localizeContent', () => {
  it('fills the figures into the translation, in the format of the language', () => {
    const catalog = { 'It cost {0}% on {1}.': 'Le {1}, le coût était de {0} %.' }
    expect(getBody('- It cost 0.25% on December 23, 2026.', catalog)).toBe(
      '- Le 23 décembre 2026, le coût était de 0,25 %.',
    )
  })

  it('keeps an untranslated sentence in English, figures included', () => {
    expect(getBody('It cost 0.25%.', {})).toBe('It cost 0.25%.')
  })

  it('translates table cells and leaves code blocks alone', () => {
    const body = '| Fee | Note |\n| --- | --- |\n| 0.25% | Fee |\n\n```ts\nFee\n```'
    expect(getBody(body, { Fee: 'Frais', Note: 'Remarque' })).toBe(
      '| Frais | Remarque |\n| --- | --- |\n| 0,25% | Frais |\n\n```ts\nFee\n```',
    )
  })

  it('gives the pages back unchanged when every key is its own translation', () => {
    ;[...APP_GUIDES, ...CONTENT_ROUTES.map(({ path }) => getPageContent(path))].forEach((content) => {
      const identity = Object.fromEntries(getCatalogKeys(content).map((key) => [key, key]))
      expect(localizeContent(content, identity, 'en-US')).toEqual(content)
    })
  })
})
