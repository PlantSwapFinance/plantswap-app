import { useEffect, useState } from 'react'
import { CONTENT_LOCALES, ContentCatalog, localizeContent } from 'config/content/localize'
import type { PageContent } from 'config/content/types'
import { useTranslation } from 'contexts/Localization'
import { fetchLocale } from 'contexts/Localization/helpers'
import memoizeAsync from 'utils/memoizeAsync'

const fetchCatalog = memoizeAsync(
  (locale: string): Promise<ContentCatalog> => fetchLocale(`content/${locale}`),
  (locale) => locale,
)

/** The content in the language of the app. It is in English until its translation is loaded, or without one. */
const useLocalizedContent = <Content extends PageContent>(content: Content | undefined): Content | undefined => {
  const { currentLanguage } = useTranslation()
  const { locale } = currentLanguage
  const [loaded, setLoaded] = useState<{ locale: string; catalog: ContentCatalog }>()

  useEffect(() => {
    if (!CONTENT_LOCALES.includes(locale)) return undefined
    let isCurrent = true
    fetchCatalog(locale)
      .then((catalog) => {
        if (isCurrent) setLoaded({ locale, catalog })
      })
      .catch((error) => console.error(`Failed to load the ${locale} content`, error))
    return () => {
      isCurrent = false
    }
  }, [locale])

  return content && loaded?.locale === locale ? localizeContent(content, loaded.catalog, locale) : content
}

export default useLocalizedContent
