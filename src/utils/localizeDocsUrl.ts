const DOCS_URL = 'https://docs.plantswap.finance'

/** Folder of each translation of the docs site. */
const DOCS_FOLDERS: Record<string, string> = { 'fr-FR': 'fr', 'es-ES': 'es', 'zh-CN': 'zh' }

/** Points an address of the docs site at its translation. Any other address is returned as it is. */
const localizeDocsUrl = (url: string, locale: string): string => {
  const folder = DOCS_FOLDERS[locale]
  return folder && url.startsWith(`${DOCS_URL}/`) ? `${DOCS_URL}/${folder}${url.slice(DOCS_URL.length)}` : url
}

export default localizeDocsUrl
