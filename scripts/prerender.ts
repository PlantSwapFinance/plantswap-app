/**
 * Post-build step: writes crawler-readable HTML for every indexable route,
 * plus build/llms.txt.
 *
 * PlantSwap is a client-rendered SPA, so without this every URL serves the
 * same index.html: home title, no canonical and an empty <div id="root">.
 * Google renders JavaScript, but Bing's first pass, social unfurlers and AI
 * crawlers (GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot, …) mostly do not.
 *
 * For each route in INDEXABLE_ROUTES this script copies build/index.html,
 * replaces the block between <!-- seo:start --> and <!-- seo:end --> with that
 * route's title, description, canonical, Open Graph, Twitter and JSON-LD
 * (same data PageMeta uses in the app), and fills #root with the page's static
 * text and links. The text comes from src/config/content, which the app renders
 * too, so crawlers and users read the same words. React's createRoot replaces
 * #root on load and src/index.tsx removes the [data-prerender] head tags, so
 * users still get the normal app.
 *
 * Documentation pages are also written as Markdown (build/<route>.md) and
 * joined in build/llms-full.txt, for tools that prefer plain text.
 *
 * Files are written as build/<route>.html (e.g. build/farms.html,
 * build/foundation/donate.html). Netlify serves /farms from farms.html before
 * applying the /* rewrite in public/_redirects, without adding a trailing
 * slash, which keeps the URL equal to the canonical. Those rewrites point at
 * build/app.html, a neutral SPA shell, so index.html only ever serves /.
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import {
  DEFAULT_META,
  DEFAULT_OG_IMAGE,
  INDEXABLE_ROUTES,
  INDEX_ROBOTS,
  NOINDEX_ROBOTS,
  OG_IMAGE_SIZES,
  SITE_NAME,
  SITE_URL,
  getCanonicalUrl,
  getCustomMeta,
  getIndexableRoute,
  getPageSchemas,
  type IndexableRoute,
} from '../src/config/constants/meta'
import { PROJECT_FAQ } from '../src/config/constants/faq'
import { getPageContent } from '../src/config/content'
import { getAppGuide } from '../src/config/content/appGuides'
import {
  CONTENT_GROUPS,
  CONTENT_ROUTES,
  DOCS_GUIDES,
  getContentRoute,
  getDocsGuide,
} from '../src/config/content/registry'
import { getContentSchemas } from '../src/config/content/schema'
import type { ContentImage, ContentRoute, PageContent } from '../src/config/content/types'
import { ROADMAP_INTRO, ROADMAP_NEXT, ROADMAP_SHIPPED } from '../src/config/constants/roadmap'
import formatPartialDate from '../src/utils/formatPartialDate'
import {
  DOCUMENTATION_INTRO,
  DOCUMENTATION_SECTIONS,
  DOCUMENTATION_TITLE,
  NETWORK_SETTINGS,
  NETWORK_SETUP,
} from '../src/config/constants/documentation'
import donations from '../src/config/constants/donations'
import { PLANT_ADDRESS } from '../src/config/content/facts'
import {
  FUND_EXPLORER_URL,
  FUND_SOURCE,
  FUND_SPLIT_ANSWER,
  FUND_SPLIT_TITLE,
  FUND_TITLE,
} from '../src/config/constants/fundContent'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const BUILD = path.join(__dirname, '..', 'build')
const TEMPLATE = path.join(BUILD, 'index.html')
const SEO_BLOCK = /<!-- seo:start -->[\s\S]*?<!-- seo:end -->/
const ROOT_DIV = '<div id="root"></div>'

const HOME_HEADING = 'PlantSwap on BNB Smart Chain'
const BRAND_SUFFIX = ` | ${SITE_NAME}`

// Same identity translator the app falls back to when a key has no translation.
const t = (key: string) => key

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// JSON inside <script> must not be able to close the tag.
const jsonLd = (data: Record<string, unknown>) => JSON.stringify(data).replace(/</g, '\\u003c')

const PRERENDER_STYLE = `<style data-prerender>
      .prerender{max-width:720px;margin:0 auto;padding:32px 16px;font-family:Kanit,system-ui,sans-serif;line-height:1.6;color:#280d5f}
      .prerender a{color:#1fc7d4;overflow-wrap:anywhere}
      .prerender table{display:block;overflow-x:auto;border-collapse:collapse}
      .prerender th,.prerender td{padding:8px;border-bottom:1px solid #e7e3eb;text-align:left;vertical-align:top}
      .prerender figure{margin:0 0 16px}
      .prerender figure img{display:block;width:100%;height:auto}
      .prerender pre{overflow-x:auto}
      .prerender nav ul{display:flex;flex-wrap:wrap;gap:8px 16px;list-style:none;padding:0}
    </style>`

const renderHead = (routePath: string) => {
  const meta = { ...DEFAULT_META, ...(getCustomMeta(routePath, t) || {}) }
  const { title, description, image } = meta
  if (!meta.description || !meta.title || meta.noindex || meta.title === DEFAULT_META.title) {
    throw new Error(`[prerender] Missing indexable metadata for ${routePath}`)
  }
  const canonical = getCanonicalUrl(routePath)
  const content = getPageContent(routePath) ?? getAppGuide(routePath)
  const schemas = [
    ...getPageSchemas(routePath, meta),
    ...(content ? getContentSchemas(content, canonical, getContentRoute(routePath)) : []),
  ]
  const imageSize = OG_IMAGE_SIZES[image]

  const tags = [
    `<title data-prerender>${escapeHtml(title)}</title>`,
    `<meta data-prerender name="description" content="${escapeHtml(description)}" />`,
    `<meta data-prerender name="robots" content="${INDEX_ROBOTS}" />`,
    `<link data-prerender rel="canonical" href="${canonical}" />`,
    `<meta data-prerender property="og:title" content="${escapeHtml(title)}" />`,
    `<meta data-prerender property="og:description" content="${escapeHtml(description)}" />`,
    `<meta data-prerender property="og:url" content="${canonical}" />`,
    `<meta data-prerender property="og:image" content="${image}" />`,
    ...(imageSize
      ? [
          `<meta data-prerender property="og:image:width" content="${imageSize[0]}" />`,
          `<meta data-prerender property="og:image:height" content="${imageSize[1]}" />`,
        ]
      : []),
    `<meta data-prerender property="og:image:alt" content="${escapeHtml(title)}" />`,
    `<meta data-prerender name="twitter:title" content="${escapeHtml(title)}" />`,
    `<meta data-prerender name="twitter:description" content="${escapeHtml(description)}" />`,
    `<meta data-prerender name="twitter:image" content="${image}" />`,
    ...(getContentRoute(routePath)
      ? [`<link data-prerender rel="alternate" type="text/markdown" href="${canonical}.md" />`]
      : []),
    ...schemas.map((s) => `<script data-prerender type="application/ld+json">${jsonLd(s)}</script>`),
    PRERENDER_STYLE,
  ]
  return { meta, block: `<!-- seo:start -->\n    ${tags.join('\n    ')}\n    <!-- seo:end -->` }
}

const link = (href: string, label: string) => `<a href="${escapeHtml(href)}">${escapeHtml(label)}</a>`
const list = (items: string[]) => `<ul>${items.map((item) => `<li>${item}</li>`).join('')}</ul>`
const section = (id: string, title: string, body: string) =>
  `<section id="${id}"><h2>${escapeHtml(title)}</h2>${body}</section>`
const paragraph = (text: string) => `<p>${escapeHtml(text)}</p>`
const markdown = (text: string) =>
  renderToStaticMarkup(createElement(ReactMarkdown, { remarkPlugins: [remarkGfm] }, text))

const figure = ({ src, alt, caption, width, height }: ContentImage) =>
  `<figure><img src="${src}" alt="${escapeHtml(alt)}" width="${width}" height="${height}" loading="lazy" decoding="async" /><figcaption>${escapeHtml(caption)}</figcaption></figure>`

const FAQ_HEADING = 'Common questions'
const RELATED_HEADING = 'Related pages'

const relatedRoutes = (content: PageContent) =>
  content.related.map((relatedPath) => {
    const route = getDocsGuide(relatedPath) ?? getIndexableRoute(relatedPath)
    if (!route) throw new Error(`[prerender] ${content.path} links to an unpublished route: ${relatedPath}`)
    return route
  })

// Mirrors src/components/Content/ContentSections.tsx: same order, headings and ids.
const renderContent = (content: PageContent) => {
  const { intro, steps, sections, terms = [], faq } = content
  const related = relatedRoutes(content)
  return [
    markdown(intro),
    steps
      ? section(
          'steps',
          steps.heading,
          `<ol>${steps.items
            .map(
              ({ name, text }, index) =>
                `<li id="step-${index + 1}"><h3>${escapeHtml(name)}</h3>${markdown(text)}</li>`,
            )
            .join('')}</ol>`,
        )
      : '',
    ...sections.map(({ id, heading, body, image }) =>
      section(id, heading, (image ? figure(image) : '') + markdown(body)),
    ),
    ...terms.map(({ id, term, definition }) => section(id, term, markdown(definition))),
    faq
      ? section(
          'faq',
          FAQ_HEADING,
          faq.map(({ question, answer }) => `<h3>${escapeHtml(question)}</h3>${markdown(answer)}`).join(''),
        )
      : '',
    related.length ? `<h2>${RELATED_HEADING}</h2>${list(related.map((route) => link(route.path, route.name)))}` : '',
  ].join('')
}

// Site-relative links would not resolve once the file is read outside the site.
const absoluteLinks = (text: string) => text.replace(/\]\(\//g, `](${SITE_URL}/`)

const markdownImage = (image?: ContentImage) => (image ? [`![${image.alt}](${image.src})`] : [])

const renderMarkdownFile = (route: ContentRoute, content: PageContent) => {
  const { intro, steps, sections, terms = [], faq = [] } = content
  return `${absoluteLinks(
    [
      `# ${route.heading}`,
      `Source: ${getCanonicalUrl(route.path)}\nUpdated: ${route.updated}`,
      intro,
      ...(steps
        ? [
            `## ${steps.heading}`,
            steps.items.map(({ name, text }, index) => `${index + 1}. **${name}.** ${text}`).join('\n'),
          ]
        : []),
      ...sections.flatMap(({ heading, body, image }) => [`## ${heading}`, ...markdownImage(image), body]),
      ...terms.flatMap(({ term, definition }) => [`## ${term}`, definition]),
      ...(faq.length ? [`## ${FAQ_HEADING}`] : []),
      ...faq.flatMap(({ question, answer }) => [`### ${question}`, answer]),
    ].join('\n\n'),
  )}\n`
}

const renderDocumentation = () =>
  DOCUMENTATION_SECTIONS.map(({ id, title, answer, links }) => {
    const setup =
      id === 'connect-wallet'
        ? paragraph(NETWORK_SETUP) +
          `<dl>${NETWORK_SETTINGS.map(
            ([label, value]) => `<dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd>`,
          ).join('')}</dl>`
        : ''
    return section(id, title, paragraph(answer) + setup + list(links.map(({ href, label }) => link(href, label))))
  }).join('')

const renderFund = () =>
  section(
    'fund-split',
    FUND_SPLIT_TITLE,
    paragraph(FUND_SPLIT_ANSWER) +
      paragraph(FUND_SOURCE) +
      list([
        link(FUND_EXPLORER_URL, 'Verify the Development Fund wallet on BscScan'),
        link('/developmentfund/split', 'See the fund wallets'),
      ]),
  ) +
  section(
    'donations',
    'Donations on-chain',
    list(
      donations.map(({ recipient, amountUsd, date, txUrl }) =>
        link(txUrl, `${date.slice(0, 10)} · ${amountUsd} USD · ${recipient}`),
      ),
    ),
  )

const renderBody = (routePath: string, title: string, description: string) => {
  let heading = title.replace(BRAND_SUFFIX, '')
  const contentRoute = getContentRoute(routePath)
  const content = getPageContent(routePath) ?? getAppGuide(routePath)
  let body = content ? renderContent(content) : paragraph(description)
  if (contentRoute) {
    heading = contentRoute.heading
    body = paragraph(`Updated ${contentRoute.updated}`) + body
  }
  if (routePath === '/') {
    heading = HOME_HEADING
  }
  if (routePath === '/roadmap') {
    body =
      paragraph(ROADMAP_INTRO) +
      section(
        'shipped',
        'Shipped',
        list(ROADMAP_SHIPPED.map(({ date, text }) => escapeHtml(`${text} (${formatPartialDate(date, 'en-US')})`))),
      ) +
      section('next', 'Up next', list(ROADMAP_NEXT.map(escapeHtml)))
  }
  if (routePath === '/documentation') {
    heading = DOCUMENTATION_TITLE
    body =
      paragraph(DOCUMENTATION_INTRO) +
      renderDocumentation() +
      section(
        'guides',
        'Guides',
        list(DOCS_GUIDES.map((guide) => `${link(guide.path, guide.name)}: ${escapeHtml(guide.description)}`)),
      ) +
      CONTENT_GROUPS.map(({ id, group, heading: groupHeading }) =>
        section(
          id,
          groupHeading,
          list(
            CONTENT_ROUTES.filter((route) => route.group === group).map(
              (route) => `${link(route.path, route.name)}: ${escapeHtml(route.description)}`,
            ),
          ),
        ),
      ).join('')
  }
  if (routePath === '/developmentfund') {
    heading = FUND_TITLE
    body = renderFund() + body
  }
  if (routePath === '/project') {
    heading = 'About PlantSwap'
    body = `${PROJECT_FAQ.map(({ id, question, answer, link: source }) =>
      section(id, question, paragraph(answer) + `<p>${link(source.href, source.label)}</p>`),
    ).join('')}${body}`
  }

  const parent = getIndexableRoute(routePath)?.parent
  const parentRoute = parent && getIndexableRoute(parent)
  const trail = parentRoute
    ? `<nav aria-label="Breadcrumb">${link('/', 'Home')} / ${link(parentRoute.path, parentRoute.name)}</nav>`
    : ''
  const links = INDEXABLE_ROUTES.filter((route) => route.path !== routePath).map((route) =>
    link(route.path, route.name),
  )
  return `<div id="root"><div class="prerender">
      <header><a href="/"><img src="/logo.png" alt="" width="48" height="48" /> ${SITE_NAME}</a></header>
      <main>${trail}<h1>${escapeHtml(heading)}</h1>${body}</main>
      <nav aria-label="${SITE_NAME} pages">${list(links)}</nav>
    </div></div>`
}

const outputFile = (routePath: string) =>
  routePath === '/' ? TEMPLATE : path.join(BUILD, `${routePath.replace(/^\//, '')}.html`)

const renderLlmsTxt = (pages: (IndexableRoute & { description: string })[]) => {
  const groups = [
    {
      heading: 'Guides',
      routes: ['/documentation', '/project'],
      extra: DOCS_GUIDES.map((guide) => `- [${guide.name}](${guide.path}): ${guide.description}`),
    },
    {
      heading: 'Reference',
      routes: CONTENT_ROUTES.filter(({ group }) => group === 'reference').map(({ path: refPath }) => refPath),
      extra: [
        '- [PlantSwap smart contracts](https://github.com/PlantSwapFinance/plantswapfinance-contracts): Contract source code on GitHub',
      ],
    },
    {
      heading: 'Calculators',
      routes: CONTENT_ROUTES.filter(({ group }) => group === 'tool').map(({ path: toolPath }) => toolPath),
    },
    { heading: 'Trading and staking', routes: ['/swap', '/farms', '/gardens', '/verticalgardens', '/foundation/buy'] },
    {
      heading: 'Funding and governance',
      routes: ['/developmentfund', '/foundation', '/foundation/donate', '/vote', '/roadmap'],
    },
  ]
  return [
    `# ${SITE_NAME}`,
    '',
    `> ${DEFAULT_META.description}`,
    '',
    `PLANT contract address on BNB Smart Chain (chain ID 56): ${PLANT_ADDRESS}`,
    '',
    'PlantSwap (plantswap.finance) is not related to apps for trading houseplants, or to PLANT tokens on other networks.',
    '',
    'Swaps use PancakeSwap V2 liquidity. PLANT is staked in Gardens; the older Pools ended on May 31, 2021.',
    '',
    'Reference and calculator pages are also available as Markdown: add .md to the URL.',
    '',
    ...groups.flatMap(({ heading, routes, extra = [] }) => [
      `## ${heading}`,
      '',
      ...routes.map((route) => {
        const page = pages.find(({ path }) => path === route)
        if (!page) throw new Error(`[prerender] llms.txt references an unpublished route: ${route}`)
        return `- [${page.name}](${getCanonicalUrl(page.path)}): ${page.description}`
      }),
      ...extra,
      '',
    ]),
    '## Optional',
    '',
    `- [Full text](${SITE_URL}/llms-full.txt): All references and calculators in one Markdown file`,
    `- [Sitemap](${SITE_URL}/sitemap.xml): Every indexable page`,
    '',
  ].join('\n')
}

const template = fs.readFileSync(TEMPLATE, 'utf8')
if (!SEO_BLOCK.test(template) || !template.includes(ROOT_DIV)) {
  throw new Error('[prerender] build/index.html is missing the seo:start/seo:end markers or an empty #root')
}

const titles = new Set<string>()
const paths = new Set<string>()
const pages = INDEXABLE_ROUTES.map((route) => {
  const { meta, block } = renderHead(route.path)
  const normalizedPath = route.path.toLowerCase()
  if (route.path !== normalizedPath) {
    throw new Error(`[prerender] Netlify canonical paths must be lowercase: ${route.path}`)
  }
  if (paths.has(normalizedPath) || titles.has(meta.title)) {
    throw new Error(`[prerender] Duplicate canonical path or title for ${route.path}`)
  }
  paths.add(normalizedPath)
  titles.add(meta.title)
  const html = template
    .replace(SEO_BLOCK, () => block)
    .replace(ROOT_DIV, () => renderBody(route.path, meta.title, meta.description))
  const file = outputFile(route.path)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, html, 'utf8')
  return { ...route, description: meta.description }
})

// SPA shell for every other URL (dynamic routes, unknown paths), served via the
// /* rewrite in public/_redirects. Shell-only pages are outside the indexable
// route registry. The initial response must carry the same robots directive
// as PageMeta, including for clients that never execute JavaScript.
const shellBlock = [
  '<!-- seo:start -->',
  `<title data-prerender>${escapeHtml(DEFAULT_META.title)}</title>`,
  `<meta data-prerender name="robots" content="${NOINDEX_ROBOTS}" />`,
  `<meta data-prerender name="description" content="${escapeHtml(DEFAULT_META.description)}" />`,
  `<meta data-prerender property="og:image" content="${DEFAULT_OG_IMAGE}" />`,
  `<meta data-prerender name="twitter:image" content="${DEFAULT_OG_IMAGE}" />`,
  '<!-- seo:end -->',
].join('\n    ')
fs.writeFileSync(
  path.join(BUILD, 'app.html'),
  template.replace(SEO_BLOCK, () => shellBlock),
  'utf8',
)

fs.writeFileSync(path.join(BUILD, 'llms.txt'), renderLlmsTxt(pages), 'utf8')

const markdownFiles = CONTENT_ROUTES.map((route) => {
  const text = renderMarkdownFile(route, getPageContent(route.path))
  fs.writeFileSync(path.join(BUILD, `${route.path.slice(1)}.md`), text, 'utf8')
  return text
})
fs.writeFileSync(path.join(BUILD, 'llms-full.txt'), markdownFiles.join('\n---\n\n'), 'utf8')

// eslint-disable-next-line no-console
console.log(`[prerender] wrote ${pages.length} pages, ${markdownFiles.length} Markdown files and llms.txt to ${BUILD}`)
