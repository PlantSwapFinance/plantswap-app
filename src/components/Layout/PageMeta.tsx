import { useTranslation } from 'contexts/Localization'
import { Helmet } from 'react-helmet-async'
import { useLocation } from 'react-router-dom'
import {
  DEFAULT_META,
  getCustomMeta,
  INDEX_ROBOTS,
  NOINDEX_ROBOTS,
  getCanonicalUrl,
  getPageSchemas,
  getIndexableRoute,
} from 'config/constants/meta'

const PageMeta = () => {
  const { t, currentLanguage } = useTranslation()
  const { pathname } = useLocation()

  const route = getIndexableRoute(pathname)
  const pageMeta = getCustomMeta(route?.path ?? pathname, t)
  const meta = { ...DEFAULT_META, description: t(DEFAULT_META.description), ...pageMeta }
  const { title, description, image } = meta
  const canonical = route ? getCanonicalUrl(route.path) : undefined
  const schemas = route ? getPageSchemas(route.path, meta) : []

  return (
    <Helmet>
      <html lang={currentLanguage.locale} />
      <title>{title}</title>
      {description && <meta name="description" content={description} />}
      <meta name="robots" content={route ? INDEX_ROBOTS : NOINDEX_ROBOTS} />
      {canonical && <link rel="canonical" href={canonical} />}

      <meta property="og:title" content={title} />
      {description && <meta property="og:description" content={description} />}
      {canonical && <meta property="og:url" content={canonical} />}
      <meta property="og:image" content={image} />
      <meta property="og:image:alt" content={title} />

      <meta name="twitter:title" content={title} />
      {description && <meta name="twitter:description" content={description} />}
      <meta name="twitter:image" content={image} />

      {schemas.map((schema) => (
        <script key={String(schema['@type'])} type="application/ld+json">
          {JSON.stringify(schema)}
        </script>
      ))}
    </Helmet>
  )
}

export default PageMeta
