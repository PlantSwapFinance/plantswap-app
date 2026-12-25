/** The pages that have a place in the valley. */
export type Place = 'home' | 'farms'

/** `null` for pages without a place: there the canvas is hidden and does not render. */
export const getPlace = (pathname: string): Place | null => {
  if (pathname === '/') return 'home'
  if (/^\/farms(\/|$)/.test(pathname)) return 'farms'
  return null
}
