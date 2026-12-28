/** Writes a Unix timestamp, in seconds, as a date and time in the language of the app. */
const formatDateTime = (timestamp: number, locale: string): string =>
  new Date(timestamp * 1000).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' })

export default formatDateTime
