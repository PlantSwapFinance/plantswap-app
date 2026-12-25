/** The places of the valley. Several pages can share one. */
export type Place =
  | 'home'
  | 'farms'
  | 'gardens'
  | 'verticalGardens'
  | 'finishedPools'
  | 'trade'
  | 'collectibles'
  | 'collectiblesFarms'
  | 'market'
  | 'foundation'
  | 'fund'
  | 'treasury'
  | 'roadmap'
  | 'treeToken'
  | 'project'
  | 'council'
  | 'library'
  | 'mailbox'
  | 'teams'
  | 'cabin'

/** First match wins. Paths are matched whole, or up to a slash. */
const ROUTES: [string, Place][] = [
  ['/farms', 'farms'],
  ['/gardens', 'gardens'],
  ['/verticalgardens', 'verticalGardens'],
  ['/pools', 'finishedPools'],
  ['/swap', 'trade'],
  ['/liquidity', 'trade'],
  ['/find', 'trade'],
  ['/add', 'trade'],
  ['/remove', 'trade'],
  ['/foundation/buy', 'trade'],
  ['/collectiblesfarms', 'collectiblesFarms'],
  ['/collectibles', 'collectibles'],
  ['/developmentfund/split', 'treasury'],
  ['/developmentfund', 'fund'],
  ['/roadmap', 'roadmap'],
  ['/tree', 'treeToken'],
  ['/project', 'project'],
  ['/vote', 'council'],
  ['/documentation', 'library'],
  ['/tools', 'library'],
  ['/plant-token', 'library'],
  ['/contact-us', 'mailbox'],
  ['/teams', 'teams'],
  ['/profile', 'cabin'],
]

/** Pages whose sub-pages have no header for the valley to show through. */
const EXACT: Record<string, Place> = {
  '/': 'home',
  '/foundation': 'foundation',
  '/market': 'market',
  '/voting': 'council',
}

/** `null` for pages without a place: there the canvas is hidden and does not render. */
export const getPlace = (pathname: string): Place | null => {
  // The router ignores case and a slash at the end, and the menu's links rely on it.
  const path = pathname.toLowerCase().replace(/\/+$/, '') || '/'
  if (EXACT[path]) return EXACT[path]
  return ROUTES.find(([route]) => path === route || path.startsWith(`${route}/`))?.[1] ?? null
}
