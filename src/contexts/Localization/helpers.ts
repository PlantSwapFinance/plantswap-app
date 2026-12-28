import { EN } from 'config/localization/languages'

// Ends with a slash. Another one after it would make "//locales/…", which is the address of a site named "locales".
const publicUrl = import.meta.env.BASE_URL

export const LS_KEY = 'plantswap_language'

export const fetchLocale = async (locale) => {
  const response = await fetch(`${publicUrl}locales/${locale}.json`)
  if (!response.ok) throw new Error(`Failed to load the ${locale} texts: ${response.status}`)
  const data = await response.json()
  return data
}

export const getLanguageCodeFromLS = () => {
  try {
    const codeFromStorage = localStorage.getItem(LS_KEY)

    return codeFromStorage || EN.locale
  } catch {
    return EN.locale
  }
}
