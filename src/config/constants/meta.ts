import { CONTENT_ROUTES, getContentRoute } from '../content/registry'
import contracts from './contracts'
import { PROJECT_FAQ } from './faq'
import type { ContextApi } from 'contexts/Localization/types'
import type { PageMeta } from './types'

export const SITE_URL = 'https://plantswap.finance'
export const SITE_NAME = 'PlantSwap'

const og = (filename: string) => `${SITE_URL}/images/${filename}`

export const DEFAULT_OG_IMAGE = og('og/home.png')

// 1200x630 PNG cards: X, Facebook, LinkedIn, Slack and most chat apps do not render SVG share images.
export const OG_IMAGES = {
  documentation: og('og/documentation.png'),
  reference: og('og/plant-token.png'),
  tool: og('og/calculators.png'),
  vote: og('og/governance.png'),
  swap: og('og/swap.png'),
  farms: og('og/earn.png'),
  garden: og('og/earn.png'),
  verticalGardens: og('og/earn.png'),
  collectiblesFarms: og('og/earn.png'),
  collectibles: og('og/collectibles.png'),
  foundation: og('og/impact.png'),
  developmentFund: og('og/impact.png'),
  project: og('og/project.png'),
  roadmap: og('og/project.png'),
  tree: og('og/impact.png'),
  teams: og('og/collectibles.png'),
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

const proposalSchema = (t: ContextApi['t'], path: string, section: 'Foundation' | 'Voting', parent: string) => ({
  title: joinTitle(section === 'Foundation' ? t('Foundation Proposal') : t('Voting Proposal'), 'PlantSwap'),
  description:
    section === 'Foundation'
      ? t('PlantSwap Foundation proposal — community-voted environmental funding.')
      : t('PlantSwap governance proposal — community voting.'),
  image: OG_IMAGES.foundation,
  path,
  schema: breadcrumb([
    { name: 'Home', item: `${SITE_URL}/` },
    { name: section, item: `${SITE_URL}${parent}` },
    { name: 'Proposal', item: `${SITE_URL}${path}` },
  ]),
})

export const getCustomMeta = (path: string, t: ContextApi['t']): PageMeta | null => {
  const content = getContentRoute(path)
  if (content) {
    return buildMeta(path, t(content.title), t(content.description), OG_IMAGES[content.group])
  }

  if (path === '/') {
    return {
      title: t('PlantSwap — Swap, Stake and Farm on BNB Smart Chain'),
      description: t(
        'Swap BEP-20 tokens, stake PLANT and farm with LP tokens on BNB Smart Chain. 45% of the PlantSwap Development Fund is set aside for planting trees.',
      ),
      image: DEFAULT_OG_IMAGE,
      path,
    }
  }

  // Foundation family
  if (path === '/foundation') {
    return withMetaPath(
      buildMeta(
        path,
        t('Foundation — Environmental Funding'),
        t(
          'How the PlantSwap Foundation funds environmental work, where the money comes from, the donations made so far, and how to suggest a non-profit.',
        ),
        OG_IMAGES.foundation,
      ),
      path,
    )
  }
  if (path === '/foundation/donate') {
    return withMetaPath(
      buildMeta(
        path,
        t('Donate to the Development Fund'),
        t(
          'Donate BNB or a BEP-20 token to the PlantSwap Development Fund wallet. See the recipient address and how the fund is split before you confirm.',
        ),
        OG_IMAGES.foundation,
      ),
      path,
    )
  }
  if (path === '/foundation/buy') {
    return withMetaPath(
      buildMeta(
        path,
        t('Buy PLANT at a Fixed Price'),
        t(
          'Buy PLANT from the PlantSwap Foundation at a fixed price with BUSD, USDT or USDC. See where each payment goes and how the price compares with the market.',
        ),
        OG_IMAGES.foundation,
      ),
      path,
    )
  }
  if (path === '/foundation/proposal/create') {
    return withMetaPath(
      buildMeta(path, t('Create Proposal'), t('Create a PlantSwap Foundation proposal.'), OG_IMAGES.foundation, true),
      path,
    )
  }
  if (/^\/foundation\/proposal\/\d+/.test(path)) {
    return { ...proposalSchema(t, path, 'Foundation', '/foundation'), path }
  }
  if (/^\/foundation\/nonprofit\/\d+/.test(path)) {
    return {
      title: joinTitle(t('Nonprofit'), 'PlantSwap'),
      description: t('PlantSwap Foundation nonprofit partner — environmental organization funded by the community.'),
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
        t('PlantSwap governance voting — review and vote on community proposals.'),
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
        t('Create a PlantSwap governance proposal.'),
        OG_IMAGES.foundation,
        true,
      ),
      path,
    )
  }
  if (/^\/voting\/proposal\/\d+/.test(path)) {
    return { ...proposalSchema(t, path, 'Voting', '/voting'), path }
  }

  // Teams
  if (path === '/teams') {
    return withMetaPath(
      buildMeta(
        path,
        t('Teams Leaderboard'),
        t(
          'See how the three PlantSwap teams, Rainforest, NewTrees and Wildlife, rank by member points, and how to join one.',
        ),
        OG_IMAGES.teams,
      ),
      path,
    )
  }
  if (/^\/teams\/\d+/.test(path)) {
    return {
      title: joinTitle(t('Team'), 'PlantSwap'),
      description: t('PlantSwap team page — members and standings.'),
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
    return withMetaPath(buildMeta(path, t('Dashboard'), t('Your PlantSwap dashboard.'), undefined, true), path)
  }

  // Liquidity flow — noindexed
  if (path === '/liquidity' || path === '/find') {
    return withMetaPath(
      buildMeta(path, t('Liquidity'), t('PlantSwap liquidity pools on Binance Smart Chain.'), undefined, true),
      path,
    )
  }
  if (path.startsWith('/add') || path.startsWith('/remove') || path.startsWith('/create')) {
    return withMetaPath(
      buildMeta(path, t('Add Liquidity'), t('PlantSwap liquidity pools on Binance Smart Chain.'), undefined, true),
      path,
    )
  }

  // Swap params — noindexed
  if (path.startsWith('/swap/')) {
    return withMetaPath(
      buildMeta(path, t('Swap Output'), t('Swap a specific token on PlantSwap.'), undefined, true),
      path,
    )
  }

  // Marketing pages
  if (path === '/swap') {
    return withMetaPath(
      buildMeta(
        path,
        t('Swap BEP-20 Tokens on BNB Smart Chain'),
        t(
          'Swap BEP-20 tokens on BNB Smart Chain from your own wallet. PlantSwap routes trades through PancakeSwap V2 and adds no fee of its own.',
        ),
        OG_IMAGES.swap,
      ),
      path,
    )
  }
  if (path === '/farms') {
    return withMetaPath(
      buildMeta(
        path,
        t('Farms — Stake PLANT-BNB LP to Earn PLANT'),
        t(
          'Stake PLANT-BNB LP tokens to earn PLANT on BNB Smart Chain. See which farms pay rewards, their share of the emission, fees and risks.',
        ),
        OG_IMAGES.farms,
      ),
      path,
    )
  }
  if (path === '/gardens') {
    return withMetaPath(
      buildMeta(
        path,
        t('Gardens — Stake PLANT to Earn PLANT'),
        t(
          'Stake a single token in a PlantSwap garden to earn PLANT. No lock and no deposit fee in the PLANT Garden. Compare the gardens and their fees.',
        ),
        OG_IMAGES.garden,
      ),
      path,
    )
  }
  if (path === '/verticalgardens') {
    return withMetaPath(
      buildMeta(
        path,
        t('Vertical Gardens — Stake CAKE for PLANT'),
        t(
          'Vertical gardens stake a partner token on another platform while earning PLANT. See the open CAKE garden, its deposit fee, reward cut and contract.',
        ),
        OG_IMAGES.verticalGardens,
      ),
      path,
    )
  }
  if (path === '/collectiblesfarms') {
    return withMetaPath(
      buildMeta(
        path,
        t('Collectibles Farm — Stake NFTs to Earn PLANT'),
        t(
          'Stake a PlantSwap Gardener NFT on BNB Smart Chain to earn PLANT. How the Collectibles Farm works, its reward share and the contract addresses.',
        ),
        OG_IMAGES.collectiblesFarms,
      ),
      path,
    )
  }
  if (path === '/pools') {
    return withMetaPath(
      buildMeta(
        path,
        t('Finished Pools — Withdraw Your Tokens'),
        t(
          'The PlantSwap Pools ended on May 31, 2021. Withdraw tokens you left in the PLANT, BUSD or CAKE pool, and find where to stake PLANT today.',
        ),
      ),
      path,
    )
  }
  if (path === '/collectibles') {
    return withMetaPath(
      buildMeta(
        path,
        t('Collectibles — PlantSwap Gardener NFTs'),
        t(
          'Browse the PlantSwap Gardeners, the project’s NFT collection on BNB Smart Chain. Use one as a profile picture or stake it to earn PLANT.',
        ),
        OG_IMAGES.collectibles,
      ),
      path,
    )
  }
  // Not indexed: no marketplace contract address is configured (plantswapMarket in contracts.ts).
  if (path === '/market') {
    return withMetaPath(buildMeta(path, t('NFT Market'), t('The PlantSwap NFT marketplace.'), undefined, true), path)
  }
  if (path === '/vote') {
    return withMetaPath(
      buildMeta(
        path,
        t('Governance — Vote with PLANT on Snapshot'),
        t(
          'Vote on PlantSwap proposals with the PLANT in your wallet. How voting power works, how to create a proposal, and the results of every closed vote.',
        ),
        OG_IMAGES.vote,
      ),
      path,
    )
  }
  if (path === '/documentation') {
    return withMetaPath(
      buildMeta(
        path,
        t('Documentation — BNB Smart Chain DeFi Guides'),
        t(
          'PlantSwap guides: set up a wallet, swap tokens, stake PLANT, farm with LP tokens, vote, fix failed swaps, and find smart contract addresses.',
        ),
        OG_IMAGES.documentation,
      ),
      path,
    )
  }
  if (path === '/project') {
    return withMetaPath(
      buildMeta(
        path,
        t('What Is PlantSwap? DeFi App on BNB Smart Chain'),
        t(
          'What PlantSwap is: a DeFi app on BNB Smart Chain with the PLANT token and a tree fund. Key facts, history, and how to tell it from other PlantSwaps.',
        ),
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
        t(
          'What PlantSwap has shipped since April 2021 and what is planned next for PLANT, the farms and the Foundation.',
        ),
        OG_IMAGES.roadmap,
      ),
      path,
    )
  }
  if (path === '/tree') {
    return withMetaPath(
      buildMeta(
        path,
        t('Tree Token — A Planned Governance Token'),
        t(
          'The Tree token is a goal of the PlantSwap project, not a live token. Read what it is meant to govern and how PLANT holders vote until then.',
        ),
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
        t(
          'How the PlantSwap Development Fund is split between trees, PLANT burns and costs, what it has donated, and what its wallets hold. Verify it on-chain.',
        ),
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
        t('Get in touch with the PlantSwap team — partnerships, support, and press.'),
      ),
      path,
    )
  }
  if (path === '/profile') {
    return withMetaPath(
      buildMeta(
        path,
        t('Your Profile'),
        t('Your PlantSwap profile, achievements, and team standings.'),
        undefined,
        true,
      ),
      path,
    )
  }
  if (path === '/profile/tasks') {
    return withMetaPath(
      buildMeta(
        path,
        t('Task Center'),
        t('Complete PlantSwap tasks to earn achievements and rewards.'),
        undefined,
        true,
      ),
      path,
    )
  }
  if (path === '/competition') {
    return withMetaPath(
      buildMeta(path, t('Trading Battle'), t('PlantSwap trading battle — compete for the top spot.')),
      path,
    )
  }
  if (path === '/prediction') {
    return withMetaPath(
      buildMeta(path, t('Prediction'), t('PlantSwap prediction markets — bet on token price movements.')),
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
  // Fixed <lastmod>, for pages that carry their own date.
  lastmod?: string
  // Page above this one in the breadcrumb, when it is not the home page.
  parent?: string
}

// Text under the app pages (components/PageGuide).
const GUIDE_SOURCE = 'src/config/content/appGuides.ts'

// Public, canonical pages that search engines and AI crawlers should index.
// Read by scripts/generateSitemap.ts (sitemap.xml) and scripts/prerender.ts
// (per-route static HTML and llms.txt). Dynamic routes such as
// /foundation/proposal/:id are intentionally left out.
export const INDEXABLE_ROUTES: IndexableRoute[] = [
  { path: '/', name: 'Home', changefreq: 'daily', priority: 1.0, sources: ['src/views/Home', GUIDE_SOURCE] },
  {
    path: '/documentation',
    name: 'Documentation',
    changefreq: 'monthly',
    priority: 0.8,
    sources: ['src/views/Documentation', 'src/config/constants/documentation.ts'],
  },
  { path: '/swap', name: 'Swap', changefreq: 'daily', priority: 0.9, sources: ['src/views/Swap', GUIDE_SOURCE] },
  {
    path: '/farms',
    name: 'Farms',
    changefreq: 'hourly',
    priority: 0.9,
    sources: ['src/views/Farms', 'src/components/FarmList', GUIDE_SOURCE],
  },
  {
    path: '/gardens',
    name: 'Gardens',
    changefreq: 'hourly',
    priority: 0.9,
    sources: ['src/views/Gardens', 'src/components/FarmList', GUIDE_SOURCE],
  },
  {
    path: '/pools',
    name: 'Finished pools',
    changefreq: 'yearly',
    priority: 0.3,
    sources: ['src/views/Pools', 'src/components/PoolList', GUIDE_SOURCE],
  },
  {
    path: '/verticalgardens',
    name: 'Vertical Gardens',
    changefreq: 'daily',
    priority: 0.8,
    sources: ['src/views/VerticalGardens', 'src/components/PoolList', GUIDE_SOURCE],
  },
  {
    path: '/collectiblesfarms',
    name: 'Collectibles Farms',
    changefreq: 'daily',
    priority: 0.8,
    sources: ['src/views/CollectiblesFarms', 'src/components/PoolList', GUIDE_SOURCE],
  },
  {
    path: '/collectibles',
    name: 'Collectibles',
    changefreq: 'daily',
    priority: 0.8,
    sources: ['src/views/Collectibles', 'src/components/Nft', GUIDE_SOURCE],
  },
  {
    path: '/foundation',
    name: 'Foundation',
    changefreq: 'weekly',
    priority: 0.8,
    sources: ['src/views/Foundation', GUIDE_SOURCE],
  },
  {
    path: '/foundation/buy',
    name: 'Buy PLANT at a fixed price',
    changefreq: 'weekly',
    priority: 0.7,
    sources: ['src/views/Foundation/Buy', GUIDE_SOURCE],
    parent: '/foundation',
  },
  {
    path: '/foundation/donate',
    name: 'Donate to the Development Fund',
    changefreq: 'monthly',
    priority: 0.6,
    sources: ['src/views/Foundation/Donate', 'src/config/constants/fundWallets.ts', GUIDE_SOURCE],
    parent: '/foundation',
  },
  { path: '/vote', name: 'Governance', changefreq: 'weekly', priority: 0.7, sources: ['src/views/Vote', GUIDE_SOURCE] },
  {
    path: '/project',
    name: 'Project',
    changefreq: 'monthly',
    priority: 0.7,
    sources: ['src/views/Project', 'src/config/constants/faq.ts', GUIDE_SOURCE],
  },
  {
    path: '/roadmap',
    name: 'Roadmap',
    changefreq: 'monthly',
    priority: 0.7,
    sources: ['src/views/Roadmap', 'src/config/constants/roadmap.ts'],
  },
  {
    path: '/developmentfund',
    name: 'Development Fund',
    changefreq: 'weekly',
    priority: 0.7,
    sources: [
      'src/views/DevelopmentFund',
      'src/config/constants/fundWallets.ts',
      'src/config/constants/donations.ts',
      'src/config/content/fundFlow.ts',
      GUIDE_SOURCE,
    ],
  },
  {
    path: '/tree',
    name: 'Tree Token',
    changefreq: 'yearly',
    priority: 0.4,
    sources: ['src/views/Tree', GUIDE_SOURCE],
  },
  { path: '/teams', name: 'Teams', changefreq: 'daily', priority: 0.5, sources: ['src/views/Teams', GUIDE_SOURCE] },
  {
    path: '/contact-us',
    name: 'Contact Us',
    changefreq: 'yearly',
    priority: 0.4,
    sources: ['src/views/ContactUs', GUIDE_SOURCE],
  },
  ...CONTENT_ROUTES.map(({ path, name, updated }): IndexableRoute => ({
    path,
    name,
    changefreq: 'monthly',
    priority: 0.8,
    sources: [],
    lastmod: updated,
    parent: '/documentation',
  })),
]

export const getIndexableRoute = (path: string): IndexableRoute | undefined => {
  const normalized = path.replace(/\/+$/, '').toLowerCase()
  return INDEXABLE_ROUTES.find((route) => route.path.replace(/\/+$/, '').toLowerCase() === normalized)
}

export const getCanonicalUrl = (path: string): string => `${SITE_URL}${path}`

export const INDEX_ROBOTS = 'index, follow, max-image-preview:large, max-snippet:-1'
export const NOINDEX_ROBOTS = 'noindex, follow'

// Width and height of the share images, by URL. Unlisted images are sent without dimensions.
export const OG_IMAGE_SIZES: Record<string, [number, number]> = Object.fromEntries(
  [DEFAULT_OG_IMAGE, ...Object.values(OG_IMAGES)].map((image) => [image, [1200, 630]]),
)

const WEBSITE_ID = `${SITE_URL}/#website`
const ORGANIZATION_ID = `${SITE_URL}/#organization`

const SAME_AS = [
  'https://x.com/plantswapdefi',
  'https://github.com/PlantSwapFinance',
  'https://t.me/plantswapfinance',
  'https://plantswapfinance.medium.com',
  'https://snapshot.box/#/s:plantswap.eth',
  'https://www.npmjs.com/package/@plantswap/uikit',
]

// Repeated on every page: a crawler that reads one page cannot follow an @id to the home page.
const PUBLISHER = {
  '@type': 'Organization',
  '@id': ORGANIZATION_ID,
  name: SITE_NAME,
  url: `${SITE_URL}/`,
  logo: `${SITE_URL}/logo.png`,
}

// What PlantSwap's PLANT is, to tell it apart from tokens with the same symbol.
const PLANT_TOKEN = {
  '@type': 'Thing',
  name: 'PLANT',
  alternateName: 'PlantSwap token',
  description: 'BEP-20 token of PlantSwap on BNB Smart Chain (chain ID 56)',
  identifier: contracts.plant[56],
  sameAs: `https://bscscan.com/token/${contracts.plant[56]}`,
}

const pageType = (path: string) => {
  if (path === '/project') return 'FAQPage'
  const group = getContentRoute(path)?.group
  return group === 'reference' ? 'TechArticle' : 'WebPage'
}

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
        alternateName: ['PlantSwap.finance', 'PlantSwap Finance'],
        logo: `${SITE_URL}/logo.png`,
        description: DEFAULT_META.description,
        disambiguatingDescription:
          'DeFi app on BNB Smart Chain with the PLANT token. Not related to apps or events for trading houseplants.',
        foundingDate: '2021',
        knowsAbout: ['Decentralized finance', 'BNB Smart Chain', 'Yield farming', 'Token staking', 'PLANT token'],
        sameAs: SAME_AS,
      },
    ]
  }

  const trail = [{ name: 'Home', item: `${SITE_URL}/` }]
  const parent = route.parent && getIndexableRoute(route.parent)
  if (parent) {
    trail.push({ name: parent.name, item: getCanonicalUrl(parent.path) })
  }
  const content = getContentRoute(route.path)
  trail.push({ name: route.name, item: url })

  return [
    {
      '@context': 'https://schema.org',
      '@type': pageType(route.path),
      '@id': url,
      name: meta.title,
      description: meta.description,
      url,
      inLanguage: 'en',
      isPartOf: { '@type': 'WebSite', '@id': WEBSITE_ID, name: SITE_NAME, url: `${SITE_URL}/` },
      publisher: PUBLISHER,
      ...(content && {
        headline: content.heading,
        dateModified: content.updated,
        author: PUBLISHER,
        image: meta.image,
      }),
      ...(route.path === '/plant-token' && { about: PLANT_TOKEN }),
      ...(route.path === '/project' && {
        about: { '@id': ORGANIZATION_ID },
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
