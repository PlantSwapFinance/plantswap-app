// Bump this whenever you edit the lists below.
// The Article JSON-LD emitted on /roadmap reads ROADMAP_LAST_MODIFIED for
// `dateModified` — search engines use this to decide whether to recrawl.
export const ROADMAP_LAST_MODIFIED = '2026-12-25'

export const ROADMAP_INTRO = 'What PlantSwap has shipped, and what comes next for PLANT.'

export interface RoadmapMilestone {
  /** When it shipped: 'YYYY-MM', or 'YYYY' when the month is not known. Never guess: ask whoever shipped it. */
  date: string
  text: string
}

/** Oldest first. Each one also gets a mark on its year in the tree rings of /roadmap. */
export const ROADMAP_SHIPPED: RoadmapMilestone[] = [
  { date: '2021-04', text: 'Presale of the $PLANT token on Bounce' },
  {
    date: '2021-04',
    text: 'Initial liquidity for PLANT/BNB, the first PLANT/BNB and PLANT/BUSD farms and the PLANT garden',
  },
  {
    date: '2021-04',
    text: 'Launch of the PlantSwap Development Fund: 45% of fees plant trees, 45% are burned, 10% kept in treasury',
  },
  { date: '2021-05', text: 'First on-chain donations to the Rainforest Foundation (proof of impact)' },
  { date: '2021-05', text: 'Community-driven proposals and on-chain voting on the Foundation' },
  { date: '2021-09', text: 'Collectibles and collectibles farms for NFT holders' },
]

export const ROADMAP_NEXT = [
  'Expand farms with new BSC DeFi partnerships and cross-chain yield strategies',
  'Grow gardens with more single-token auto-compounding pools for $PLANT and partner tokens',
  'Deeper Foundation tooling: recurring donations, new environmental non-profits and transparent proof-of-burn',
  'More $PLANT pools and integration with trusted BSC DeFi partners',
  'Continued documentation and developer resources for the PlantSwap ecosystem',
  'Smart contract audits and security reviews for all new contracts',
  'Cross-chain compatibility, beyond BSC',
  'Marketplace for peer-to-peer NFT trading',
  'Expanded NFT marketplace features: auctions, offers and partner collections',
]
