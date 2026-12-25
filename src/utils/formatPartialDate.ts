/**
 * Writes an ISO date with no more precision than it has: '2021' stays '2021',
 * '2021-04' becomes 'April 2021', and a full date or timestamp gets its day.
 */
const formatPartialDate = (date: string, locale?: string): string =>
  new Date(date).toLocaleDateString(locale, {
    day: date.length > 7 ? 'numeric' : undefined,
    month: date.length > 4 ? 'long' : undefined,
    year: 'numeric',
    timeZone: 'UTC',
  })

export default formatPartialDate
