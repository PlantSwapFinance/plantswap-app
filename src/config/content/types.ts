export interface ContentImage {
  /** Path in public/ */
  src: string
  /** What the image shows, for people who cannot see it */
  alt: string
  caption: string
  width: number
  height: number
}

export interface ContentSection {
  id: string
  heading: string
  /** Markdown (GFM) */
  body: string
  /** Shown above the text */
  image?: ContentImage
}

export interface ContentQuestion {
  question: string
  /** Markdown (GFM) */
  answer: string
}

export interface ContentStep {
  name: string
  /** Markdown (GFM) */
  text: string
}

export interface GlossaryTerm {
  id: string
  term: string
  /** Markdown (GFM) */
  definition: string
}

export type ContentTool = 'impermanent-loss' | 'apr-to-apy' | 'price-impact' | 'yield-farming' | 'gas-fee'

/** One page of content. The same object feeds the React view, the prerendered HTML, the Markdown file and JSON-LD. */
export interface PageContent {
  path: string
  /** Markdown (GFM). The first paragraph answers the page's question on its own. */
  intro: string
  tool?: ContentTool
  steps?: { heading: string; items: ContentStep[] }
  sections: ContentSection[]
  terms?: GlossaryTerm[]
  faq?: ContentQuestion[]
  /** Paths of related pages on this site, or addresses of guides on the docs site */
  related: string[]
}

export interface ContentRoute {
  path: string
  /** Short label for navigation, breadcrumbs and llms.txt */
  name: string
  /** H1 */
  heading: string
  /** <title>, without the brand suffix */
  title: string
  description: string
  group: 'reference' | 'tool'
  /** Date of the last edit that changed what the page says */
  updated: string
}

/** A step-by-step guide on docs.plantswap.finance */
export interface DocsGuide {
  /** Full address */
  path: string
  name: string
  description: string
}
