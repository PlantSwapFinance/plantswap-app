import fs from 'fs'
import Path from 'path'
import translations from 'config/localization/translations.json'

const sourceFiles = fs
  .readdirSync('src', { recursive: true, encoding: 'utf8' })
  .filter((file) => /\.tsx?$/.test(file) && !file.includes('__tests__') && !file.includes('.test.'))
  .map((file) => Path.join('src', file))

// The first argument of a `t(...)` call when it is a plain string, whatever its quotes and line breaks.
const TRANSLATED_TEXT = /\bt\(\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|`([^`$]*)`)/g
const SEARCH_PLACEHOLDER = /<SearchInput [^>]*?placeholder="([^"]*)"/g
const COMMENT_LINE = /^\s*(\/\/|\*).*$/gm

const getTexts = (file: string): string[] => {
  const source = fs.readFileSync(file, 'utf8').replace(COMMENT_LINE, '')
  const translated = [...source.matchAll(TRANSLATED_TEXT)].map((match) => match[1] ?? match[2] ?? match[3])
  const placeholders = [...source.matchAll(SEARCH_PLACEHOLDER)].map((match) => match[1])
  return [...translated, ...placeholders]
    .map((text) => text.replace(/\\n/g, '\n').replace(/\\(['"`\\])/g, '$1'))
    .filter((text) => text.trim())
}

describe('Translations', () => {
  it('have a value equal to their key', () => {
    expect(Object.entries(translations).filter(([key, value]) => key !== value)).toEqual([])
  })

  it('contain every text of the app', () => {
    const missing = sourceFiles.flatMap((file) =>
      getTexts(file)
        .filter((text) => !Object.hasOwn(translations, text))
        .map((text) => `${file}: ${text}`),
    )
    expect(missing).toEqual([])
  })
})
