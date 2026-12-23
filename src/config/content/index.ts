import { GUIDES } from './guides'
import { REFERENCE } from './reference'
import { TOOLS } from './tools'
import type { PageContent } from './types'

const PAGES: PageContent[] = [...GUIDES, ...REFERENCE, ...TOOLS]

export const getPageContent = (path: string): PageContent | undefined => PAGES.find((page) => page.path === path)
