/** How far the pools' numbers can be trusted, from the time they were last read. */
export type QuoteAge = 'loading' | 'fresh' | 'stale' | 'gone'

/** The pools are read with every block the app sees, which is every few seconds. */
export const STALE_AFTER_MS = 30_000
export const GONE_AFTER_MS = 120_000
export const FIRST_READ_MS = 15_000

export const getQuoteAge = (now: number, startedAt: number, readAt: number | null): QuoteAge => {
  if (readAt === null) return now - startedAt > FIRST_READ_MS ? 'gone' : 'loading'
  const age = now - readAt
  if (age > GONE_AFTER_MS) return 'gone'
  return age > STALE_AFTER_MS ? 'stale' : 'fresh'
}
