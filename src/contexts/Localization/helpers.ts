import { EN } from 'config/localization/languages'

const publicUrl = import.meta.env.BASE_URL

export const LS_KEY = 'plantswap_language'

export const fetchLocale = async (locale) => {
  const response = await fetch(`${publicUrl}/locales/${locale}.json`)
  if (!response.ok) {
    throw new Error(`Failed to fetch the ${locale} translations: ${response.status}`)
  }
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
