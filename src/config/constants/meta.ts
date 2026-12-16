import { PROJECT_FAQ } from './faq'
import type { ContextApi } from 'contexts/Localization/types'
import type { PageMeta } from './types'

export const SITE_URL = 'https://plantswap.finance'
export const SITE_NAME = 'PlantSwap'

const og = (filename: string) => `${SITE_URL}/images/${filename}`

export const DEFAULT_OG_IMAGE = og('plantswap.jpg')

// X, Facebook, LinkedIn, Slack and most chat apps do not render SVG share
// images, so every section points at the raster default until a dedicated
// 1200x630 JPG/PNG card exists for it.
export const OG_IMAGES = {
  farms: DEFAULT_OG_IMAGE,
  garden: DEFAULT_OG_IMAGE,
  verticalGardens: DEFAULT_OG_IMAGE,
  collectibles: DEFAULT_OG_IMAGE,
  foundation: DEFAULT_OG_IMAGE,
  developmentFund: DEFAULT_OG_IMAGE,
  project: DEFAULT_OG_IMAGE,
  roadmap: DEFAULT_OG_IMAGE,
  tree: DEFAULT_OG_IMAGE,
  teams: DEFAULT_OG_IMAGE,
}

export const DEFAULT_META: PageMeta = {
  title: 'PlantSwap',
  description:
    'PlantSwap is a DeFi app on BNB Smart Chain for swapping tokens, staking PLANT, and farming with LP tokens.',
  image: DEFAULT_OG_IMAGE,
}

const joinTitle = (pageTitle: string, brand: string) => `${pageTitle} | ${brand}`

const buildMeta = (path: string, title: string, description: string, image?: string, noindex = false): PageMeta => ({
  title: joinTitle(title, 'PlantSwap'),
  description,
  image: image || DEFAULT_OG_IMAGE,
  path,
  noindex,
})

const withMetaPath = (meta: PageMeta | null, path: string): PageMeta | null => {
  if (!meta) return meta
  return { ...meta, path }
}

const breadcrumb = (trail: { name: string; item: string }[]): Record<string, unknown> => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: trail.map((it, idx) => ({
    '@type': 'ListItem',
    position: idx + 1,
    name: it.name,
    item: it.item,
  })),
})

const proposalSchema = (path: string, section: 'Foundation' | 'Voting', parent: string) => ({
  title: joinTitle(`${section} Proposal`, 'PlantSwap'),
  description:
    section === 'Foundation'
      ? 'PlantSwap Foundation proposal — community-voted environmental funding.'
      : 'PlantSwap governance proposal — community voting.',
  image: OG_IMAGES.foundation,
  path,
  schema: breadcrumb([
    { name: 'Home', item: `${SITE_URL}/` },
    { name: section, item: `${SITE_URL}${parent}` },
    { name: 'Proposal', item: `${SITE_URL}${path}` },
  ]),
})

export const getCustomMeta = (path: string, t: ContextApi['t']): PageMeta | null => {
  if (path === '/') {
    return {
      title: t('PlantSwap — Swap, Stake and Farm on BNB Smart Chain'),
      description:
        'Swap tokens, stake PLANT, and farm with liquidity provider tokens on BNB Smart Chain. See how the PlantSwap Development Fund is allocated.',
      image: DEFAULT_OG_IMAGE,
      path,
    }
  }

  // Foundation family
  if (path === '/foundation') {
    return withMetaPath(
      buildMeta(
        path,
        t('Foundation — Community Environmental Funding'),
        'PlantSwap Foundation — community proposals funding rainforest protection, tree planting, and wildlife conservation.',
        OG_IMAGES.foundation,
      ),
      path,
    )
  }
  if (path === '/foundation/donate') {
    return withMetaPath(
      buildMeta(
        path,
        t('Donate to Environmental Non-Profits'),
        'Donate to PlantSwap Foundation environmental partners — rainforest protection, tree planting, wildlife conservation.',
        OG_IMAGES.foundation,
      ),
      path,
    )
  }
  if (path === '/foundation/proposal/create') {
    return withMetaPath(
      buildMeta(path, t('Create Proposal'), 'Create a PlantSwap Foundation proposal.', OG_IMAGES.foundation, true),
      path,
    )
  }
  if (/^\/foundation\/proposal\/\d+/.test(path)) {
    return { ...proposalSchema(path, 'Foundation', '/foundation'), path }
  }
  if (/^\/foundation\/nonprofit\/\d+/.test(path)) {
    return {
      title: joinTitle(t('Nonprofit'), 'PlantSwap'),
      description: 'PlantSwap Foundation nonprofit partner — environmental organization funded by the community.',
      image: OG_IMAGES.foundation,
      path,
      schema: breadcrumb([
        { name: 'Home', item: `${SITE_URL}/` },
        { name: 'Foundation', item: `${SITE_URL}/foundation` },
        { name: 'Nonprofit', item: `${SITE_URL}${path}` },
      ]),
    }
  }

  // Voting (dev-only routes; kept noindex in prod)
  if (path === '/voting') {
    return withMetaPath(
      buildMeta(
        path,
        t('Voting'),
        'PlantSwap governance voting — review and vote on community proposals.',
        OG_IMAGES.foundation,
        true,
      ),
      path,
    )
  }
  if (path === '/voting/proposal/create') {
    return withMetaPath(
      buildMeta(
        path,
        t('Create Voting Proposal'),
        'Create a PlantSwap governance proposal.',
        OG_IMAGES.foundation,
        true,
      ),
      path,
    )
  }
  if (/^\/voting\/proposal\/\d+/.test(path)) {
    return { ...proposalSchema(path, 'Voting', '/voting'), path }
  }

  // Teams
  if (path === '/teams') {
    return withMetaPath(
      buildMeta(
        path,
        t('Teams Leaderboard'),
        'PlantSwap teams leaderboard — climb the rankings and earn rewards.',
        OG_IMAGES.teams,
      ),
      path,
    )
  }
  if (/^\/teams\/\d+/.test(path)) {
    return {
      title: joinTitle(t('Team'), 'PlantSwap'),
      description: 'PlantSwap team page — members and standings.',
      image: OG_IMAGES.teams,
      path,
      schema: breadcrumb([
        { name: 'Home', item: `${SITE_URL}/` },
        { name: 'Teams', item: `${SITE_URL}/teams` },
        { name: 'Team', item: `${SITE_URL}${path}` },
      ]),
    }
  }

  // Dashboard
  if (path === '/dashboard') {
    return withMetaPath(buildMeta(path, t('Dashboard'), 'Your PlantSwap dashboard.', undefined, true), path)
  }

  // Liquidity flow — noindexed
  if (path === '/liquidity' || path === '/find') {
    return withMetaPath(
      buildMeta(path, t('Liquidity'), 'PlantSwap liquidity pools on Binance Smart Chain.', undefined, true),
      path,
    )
  }
  if (path.startsWith('/add') || path.startsWith('/remove') || path.startsWith('/create')) {
    return withMetaPath(
      buildMeta(path, t('Add Liquidity'), 'PlantSwap liquidity pools on Binance Smart Chain.', undefined, true),
      path,
    )
  }

  // Swap params — noindexed
  if (path.startsWith('/swap/')) {
    return withMetaPath(buildMeta(path, t('Swap Output'), 'Swap a specific token on PlantSwap.', undefined, true), path)
  }

  // Marketing pages
  if (path === '/swap') {
    return withMetaPath(
      buildMeta(
        path,
        t('Swap BEP-20 Tokens on BSC'),
        'Swap tokens on PlantSwap — a fast, low-fee AMM on Binance Smart Chain.',
      ),
      path,
    )
  }
  if (path === '/farms') {
    return withMetaPath(
      buildMeta(
        path,
        t('Yield Farms — Earn $PLANT with LP Tokens'),
        'Earn $PLANT and other rewards by providing liquidity to PlantSwap farms on BSC.',
        OG_IMAGES.farms,
      ),
      path,
    )
  }
  if (path === '/gardens') {
    return withMetaPath(
      buildMeta(
        path,
        t('Gardens — Stake Single Tokens to Earn $PLANT'),
        'Stake single tokens in PlantSwap gardens to earn $PLANT. Auto-compounding yield farming on BSC.',
        OG_IMAGES.garden,
      ),
      path,
    )
  }
  if (path === '/verticalgardens') {
    return withMetaPath(
      buildMeta(
        path,
        t('Vertical Gardens — Earn Yield on Partner Tokens'),
        'PlantSwap vertical gardens let you earn yield on partner tokens while supporting environmental causes.',
        OG_IMAGES.verticalGardens,
      ),
      path,
    )
  }
  if (path === '/collectiblesfarms') {
    return withMetaPath(
      buildMeta(
        path,
        t('Collectibles Farms — Stake NFTs for Rewards'),
        'Stake PlantSwap collectible NFTs to earn $PLANT and partner token rewards.',
        OG_IMAGES.collectibles,
      ),
      path,
    )
  }
  if (path === '/pools') {
    return withMetaPath(
      buildMeta(
        path,
        t('Pools — Stake $PLANT to Earn New Tokens'),
        'Stake $PLANT in PlantSwap pools to earn more tokens from new projects.',
      ),
      path,
    )
  }
  if (path === '/collectibles') {
    return withMetaPath(
      buildMeta(
        path,
        t('Collectibles — NFTs for Gamified Farming'),
        'PlantSwap collectibles — NFTs for the community, gamified farming, and more.',
        OG_IMAGES.collectibles,
      ),
      path,
    )
  }
  if (path === '/market') {
    return withMetaPath(
      buildMeta(
        path,
        t('NFT Market — Buy, Sell and Auction NFTs'),
        'Trade PlantSwap NFTs on the peer-to-peer marketplace. Buy, sell, auction, and make offers.',
      ),
      path,
    )
  }
  if (path === '/vote') {
    return withMetaPath(
      buildMeta(path, t('Vote'), 'Vote on PlantSwap governance proposals via Snapshot.', undefined, true),
      path,
    )
  }
  if (path === '/documentation') {
    return withMetaPath(
      buildMeta(
        path,
        t('Documentation — BNB Smart Chain Wallet and DeFi Guides'),
        'Set up a BNB Smart Chain wallet, swap tokens, stake PLANT, farm with LP tokens, vote on Snapshot, and find PlantSwap smart contract sources.',
      ),
      path,
    )
  }
  if (path === '/project') {
    return withMetaPath(
      buildMeta(
        path,
        t('About the Project — DeFi That Plants Trees'),
        'Learn what PlantSwap does on BNB Smart Chain, what the PLANT token is used for, and how the Development Fund works.',
        OG_IMAGES.project,
      ),
      path,
    )
  }
  if (path === '/roadmap') {
    return withMetaPath(
      buildMeta(
        path,
        t('Roadmap — Milestones and What Is Next'),
        'The PlantSwap roadmap — past milestones and what is next for $PLANT, farms, and the foundation.',
        OG_IMAGES.roadmap,
      ),
      path,
    )
  }
  if (path === '/tree') {
    return withMetaPath(
      buildMeta(
        path,
        t('Tree Token and Foundation Governance'),
        'Read the PlantSwap project’s goals for a Tree token and community governance of environmental funding.',
        OG_IMAGES.tree,
      ),
      path,
    )
  }
  if (path === '/developmentfund') {
    return withMetaPath(
      buildMeta(
        path,
        t('Development Fund — Burns and Donations'),
        'See how the PlantSwap Development Fund allocates its balance to tree planting, PLANT burns, and operating expenses. Verify donations on-chain.',
        OG_IMAGES.developmentFund,
      ),
      path,
    )
  }
  if (path === '/contact-us') {
    return withMetaPath(
      buildMeta(
        path,
        t('Contact Us — Partnerships, Support, Press'),
        'Get in touch with the PlantSwap team — partnerships, support, and press.',
      ),
      path,
    )
  }
  if (path === '/profile') {
    return withMetaPath(
      buildMeta(path, t('Your Profile'), 'Your PlantSwap profile, achievements, and team standings.', undefined, true),
      path,
    )
  }
  if (path === '/profile/tasks') {
    return withMetaPath(
      buildMeta(path, t('Task Center'), 'Complete PlantSwap tasks to earn achievements and rewards.', undefined, true),
      path,
    )
  }
  if (path === '/competition') {
    return withMetaPath(
      buildMeta(path, t('Trading Battle'), 'PlantSwap trading battle — compete for the top spot.'),
      path,
    )
  }
  if (path === '/prediction') {
    return withMetaPath(
      buildMeta(path, t('Prediction'), 'PlantSwap prediction markets — bet on token price movements.'),
      path,
    )
  }

  return null
}

export type ChangeFreq = 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never'

export interface IndexableRoute {
  path: string
  // Short label used for navigation, breadcrumbs and llms.txt.
  name: string
  changefreq: ChangeFreq
  priority: number
  // Files whose last git commit date becomes the sitemap <lastmod>.
  sources: string[]
}

// Public, canonical pages that search engines and AI crawlers should index.
// Read by scripts/generateSitemap.ts (sitemap.xml) and scripts/prerender.ts
// (per-route static HTML and llms.txt). Dynamic routes such as
// /foundation/proposal/:id are intentionally left out.
export const INDEXABLE_ROUTES: IndexableRoute[] = [
  { path: '/', name: 'Home', changefreq: 'daily', priority: 1.0, sources: ['src/views/Home'] },
  {
    path: '/documentation',
    name: 'Documentation',
    changefreq: 'monthly',
    priority: 0.8,
    sources: ['src/views/Documentation', 'src/config/constants/documentation.ts'],
  },
  { path: '/swap', name: 'Swap', changefreq: 'daily', priority: 0.9, sources: ['src/views/Swap'] },
  { path: '/farms', name: 'Farms', changefreq: 'hourly', priority: 0.9, sources: ['src/views/Farms'] },
  { path: '/gardens', name: 'Gardens', changefreq: 'hourly', priority: 0.9, sources: ['src/views/Gardens'] },
  { path: '/pools', name: 'Pools', changefreq: 'hourly', priority: 0.9, sources: ['src/views/Pools'] },
  {
    path: '/verticalgardens',
    name: 'Vertical Gardens',
    changefreq: 'daily',
    priority: 0.8,
    sources: ['src/views/VerticalGardens'],
  },
  {
    path: '/collectiblesfarms',
    name: 'Collectibles Farms',
    changefreq: 'daily',
    priority: 0.8,
    sources: ['src/views/CollectiblesFarms'],
  },
  {
    path: '/collectibles',
    name: 'Collectibles',
    changefreq: 'daily',
    priority: 0.8,
    sources: ['src/views/Collectibles'],
  },
  { path: '/market', name: 'NFT Market', changefreq: 'daily', priority: 0.8, sources: ['src/views/Market'] },
  { path: '/foundation', name: 'Foundation', changefreq: 'daily', priority: 0.8, sources: ['src/views/Foundation'] },
  {
    path: '/foundation/donate',
    name: 'Donate',
    changefreq: 'weekly',
    priority: 0.7,
    sources: ['src/views/Donation.tsx'],
  },
  {
    path: '/project',
    name: 'Project',
    changefreq: 'monthly',
    priority: 0.7,
    sources: ['src/views/Project', 'src/config/constants/faq.ts'],
  },
  { path: '/roadmap', name: 'Roadmap', changefreq: 'monthly', priority: 0.7, sources: ['src/views/Roadmap'] },
  {
    path: '/developmentfund',
    name: 'Development Fund',
    changefreq: 'weekly',
    priority: 0.7,
    sources: ['src/views/DevelopmentFund', 'src/config/constants/fundWallets.ts', 'src/config/constants/donations.ts'],
  },
  { path: '/tree', name: 'Tree Token', changefreq: 'weekly', priority: 0.7, sources: ['src/views/Tree'] },
  { path: '/teams', name: 'Teams', changefreq: 'daily', priority: 0.5, sources: ['src/views/Teams'] },
  { path: '/contact-us', name: 'Contact Us', changefreq: 'yearly', priority: 0.4, sources: ['src/views/ContactUs'] },
]

export const getIndexableRoute = (path: string): IndexableRoute | undefined => {
  const normalized = path.replace(/\/+$/, '').toLowerCase()
  return INDEXABLE_ROUTES.find((route) => route.path.replace(/\/+$/, '').toLowerCase() === normalized)
}

export const getCanonicalUrl = (path: string): string => `${SITE_URL}${path}`

export const INDEX_ROBOTS = 'index, follow, max-image-preview:large, max-snippet:-1'
export const NOINDEX_ROBOTS = 'noindex, follow'

const WEBSITE_ID = `${SITE_URL}/#website`
const ORGANIZATION_ID = `${SITE_URL}/#organization`

// Shared between prerendered HTML and the hydrated app.
export const getPageSchemas = (path: string, meta: PageMeta): Record<string, unknown>[] => {
  const route = getIndexableRoute(path)
  if (!route) return []
  const url = getCanonicalUrl(route.path)
  if (route.path === '/') {
    return [
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        '@id': WEBSITE_ID,
        url,
        name: SITE_NAME,
        alternateName: 'PlantSwap.finance',
        inLanguage: 'en',
        description: meta.description,
        publisher: { '@id': ORGANIZATION_ID },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        '@id': ORGANIZATION_ID,
        url,
        name: SITE_NAME,
        logo: `${SITE_URL}/logo.png`,
        sameAs: ['https://twitter.com/plantswap', 'https://github.com/PlantSwapFinance'],
      },
    ]
  }

  const trail = [{ name: 'Home', item: `${SITE_URL}/` }]
  if (route.path === '/foundation/donate') {
    trail.push({ name: 'Foundation', item: `${SITE_URL}/foundation` })
  }
  trail.push({ name: route.name, item: url })

  return [
    {
      '@context': 'https://schema.org',
      '@type': route.path === '/project' ? 'FAQPage' : 'WebPage',
      '@id': url,
      name: meta.title,
      description: meta.description,
      url,
      inLanguage: 'en',
      isPartOf: { '@id': WEBSITE_ID },
      publisher: { '@id': ORGANIZATION_ID },
      ...(route.path === '/project' && {
        mainEntity: PROJECT_FAQ.map(({ question, answer }) => ({
          '@type': 'Question',
          name: question,
          acceptedAnswer: { '@type': 'Answer', text: answer },
        })),
      }),
    },
    breadcrumb(trail),
  ]
}
