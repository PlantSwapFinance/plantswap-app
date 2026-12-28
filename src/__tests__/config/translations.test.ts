import fs from 'fs'
import { APP_GUIDES } from 'config/content/appGuides'
import { getPageContent } from 'config/content'
import { CONTENT_LOCALES, getCatalogKeys } from 'config/content/localize'
import { CONTENT_ROUTES } from 'config/content/registry'
import translations from 'config/localization/translations.json'
import { CONSTANT_TEXTS, getSourceTexts } from '../helpers/translatedTexts'

const readLocale = (path: string): Record<string, string> =>
  JSON.parse(fs.readFileSync(`public/locales/${path}.json`, 'utf8'))

/** The parts of a text a translation has to keep, in any order. */
const getFixedParts = (text: string) =>
  (text.match(/%[A-Za-z]\w*%|\{\d+\}|\]\([^)]*\)|`[^`]*`/g) ?? []).sort((a, b) => a.localeCompare(b))

const getMissing = (texts: string[], locale: Record<string, string>) => texts.filter((text) => !locale[text])

const getBroken = (texts: string[], locale: Record<string, string>) =>
  texts.filter((text) => locale[text] && String(getFixedParts(text)) !== String(getFixedParts(locale[text])))

const appTexts = Object.keys(translations)
const contentTexts = [
  ...new Set(
    [...APP_GUIDES, ...CONTENT_ROUTES.map(({ path }) => getPageContent(path))].flatMap((page) => getCatalogKeys(page)),
  ),
]

describe('Translations', () => {
  it('have a value equal to their key', () => {
    expect(Object.entries(translations).filter(([key, value]) => key !== value)).toEqual([])
  })

  it('contain every text of the app', () => {
    const missing = getSourceTexts()
      .filter(({ text }) => !Object.hasOwn(translations, text))
      .map(({ file, text }) => `${file}: ${text}`)
    expect(missing).toEqual([])
  })

  it('contain every text the app keeps in a constant', () => {
    expect(CONSTANT_TEXTS.filter((text) => !Object.hasOwn(translations, text))).toEqual([])
  })

  // The other languages come from Crowdin and fall back to English for what they miss.
  CONTENT_LOCALES.forEach((locale) => {
    it(`are complete in ${locale}`, () => {
      const app = readLocale(locale)
      expect(getMissing(appTexts, app)).toEqual([])
      expect(getBroken(appTexts, app)).toEqual([])
    })

    it(`cover the long-form content in ${locale}`, () => {
      const content = readLocale(`content/${locale}`)
      expect(getMissing(contentTexts, content)).toEqual([])
      expect(getBroken(contentTexts, content)).toEqual([])
    })
  })
})
