import { NETWORK_REFERENCE } from './networkReference'
import { REFERENCE } from './reference'
import { TOOLS } from './tools'
import type { PageContent } from './types'

const PAGES: PageContent[] = [...REFERENCE, ...NETWORK_REFERENCE, ...TOOLS]

export const getPageContent = (path: string): PageContent | undefined => PAGES.find((page) => page.path === path)
