import { GUIDES } from './guides'
import { NETWORK_REFERENCE } from './networkReference'
import { PLANT_GUIDES } from './plantGuides'
import { REFERENCE } from './reference'
import { SAFETY_GUIDES } from './safetyGuides'
import { TOOLS } from './tools'
import type { PageContent } from './types'

const PAGES: PageContent[] = [
  ...GUIDES,
  ...PLANT_GUIDES,
  ...SAFETY_GUIDES,
  ...REFERENCE,
  ...NETWORK_REFERENCE,
  ...TOOLS,
]

export const getPageContent = (path: string): PageContent | undefined => PAGES.find((page) => page.path === path)
