/**
 * Post-build check: fails `yarn build` when a change would make pages harder to
 * find or quote. It reads the files in build/, so it tests what is deployed.
 *
 * Checked: every indexable route has a page with one H1, a unique title, a
 * description, a self canonical, index robots, valid JSON-LD and enough text;
 * images in the text exist and have alt text; internal links and anchors resolve; the sitemap, llms.txt and robots.txt agree
 * with the routes; and through public/_redirects every app route answers 200
 * and an unknown URL answers 404.
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { INDEXABLE_ROUTES, SITE_URL, getCanonicalUrl } from '../src/config/constants/meta'
import { CONTENT_ROUTES, DOCS_GUIDES } from '../src/config/content/registry'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const BUILD = path.join(ROOT, 'build')
const MIN_WORDS = { app: 60, content: 250 }

const errors: string[] = []
const check = (condition: unknown, message: string) => {
  if (!condition) errors.push(message)
}

const read = (file: string) => {
  const full = path.join(BUILD, file)
  if (!fs.existsSync(full)) {
    errors.push(`build/${file} is missing`)
    return ''
  }
  return fs.readFileSync(full, 'utf8')
}

const pageFile = (routePath: string) => (routePath === '/' ? 'index.html' : `${routePath.slice(1)}.html`)
const matches = (html: string, pattern: RegExp) => [...html.matchAll(pattern)].map((match) => match[1])
const textOf = (html: string) => html.replace(/<style[\s\S]*?<\/style>|<[^>]+>/g, ' ')

interface BuiltPage {
  path: string
  html: string
  main: string
  ids: Set<string>
}

const pages = new Map<string, BuiltPage>(
  INDEXABLE_ROUTES.map((route) => {
    const html = read(pageFile(route.path))
    const main = html.match(/<main>([\s\S]*?)<\/main>/)?.[1] ?? ''
    return [route.path, { path: route.path, html, main, ids: new Set(matches(html, /\sid="([^"]+)"/g)) }]
  }),
)

// App routes, used for links to pages that are not prerendered and for the 404 fallback.
const redirects = fs
  .readFileSync(path.join(BUILD, '_redirects'), 'utf8')
  .split('\n')
  .filter((line) => line.trim() && !line.startsWith('#'))
  .map((line) => line.trim().split(/\s+/))
  .map(([from, to, status]) => ({ from, to, status }))
const findRule = (target: string) =>
  redirects.find(({ from }) =>
    from.endsWith('/*') ? target === from.slice(0, -2) || target.startsWith(from.slice(0, -1)) : target === from,
  )
const isReachable = (target: string) => pages.has(target) || (findRule(target)?.status ?? '404') !== '404'

const titles = new Map<string, string>()
const headings = new Map<string, string>()

pages.forEach(({ path: routePath, html, main }) => {
  if (!html) return
  const unique = (kind: string, value: string, seen: Map<string, string>) => {
    check(value, `${routePath}: no ${kind}`)
    check(!seen.has(value), `${routePath}: same ${kind} as ${seen.get(value)}: "${value}"`)
    seen.set(value, routePath)
  }
  const found = matches(html, /<title[^>]*>([^<]*)<\/title>/g)
  check(found.length === 1, `${routePath}: ${found.length} <title> tags`)
  unique('title', found[0], titles)

  const h1s = matches(main, /<h1[^>]*>([\s\S]*?)<\/h1>/g)
  check(h1s.length === 1, `${routePath}: ${h1s.length} h1 headings`)
  unique('h1', h1s[0], headings)

  const canonicals = matches(html, /<link[^>]*rel="canonical"[^>]*href="([^"]+)"/g)
  check(
    canonicals.length === 1 && canonicals[0] === getCanonicalUrl(routePath),
    `${routePath}: wrong canonical ${canonicals.join(', ') || '(none)'}`,
  )
  const robots = matches(html, /<meta[^>]*name="robots"[^>]*content="([^"]+)"/g)
  check(robots.length === 1 && !robots[0].includes('noindex'), `${routePath}: robots is "${robots.join(' | ')}"`)
  check(/<meta[^>]*name="description"[^>]*content="[^"]{50,}"/.test(html), `${routePath}: no useful description`)

  matches(html, /<meta[^>]*property="og:image"[^>]*content="([^"]+)"/g)
    .filter((image) => image.startsWith(SITE_URL))
    .forEach((image) => read(image.slice(SITE_URL.length + 1)))

  const schemas = matches(html, /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)
  check(schemas.length > 0, `${routePath}: no JSON-LD`)
  schemas.forEach((schema) => {
    try {
      JSON.parse(schema)
    } catch (error) {
      errors.push(`${routePath}: invalid JSON-LD (${(error as Error).message})`)
    }
  })

  matches(main, /<img([^>]*)>/g).forEach((attributes) => {
    const source = attributes.match(/src="([^"]+)"/)?.[1] ?? ''
    check(/alt="[^"]{20,}"/.test(attributes), `${routePath}: image ${source} has no useful alt text`)
    if (source.startsWith('/')) read(source.slice(1))
  })

  const words = textOf(main).split(/\s+/).filter(Boolean).length
  const minimum = CONTENT_ROUTES.some((route) => route.path === routePath) ? MIN_WORDS.content : MIN_WORDS.app
  check(words >= minimum, `${routePath}: only ${words} words of text (minimum ${minimum})`)

  matches(html, /<a[^>]*href="(\/[^"]*|#[^"]*)"/g).forEach((href) => {
    const [target, hash] = href.split('#')
    const targetPath = (target || routePath).split('?')[0]
    check(isReachable(targetPath), `${routePath}: links to unknown page ${href}`)
    const targetPage = pages.get(targetPath)
    if (hash && targetPage) check(targetPage.ids.has(hash), `${routePath}: links to missing anchor ${href}`)
  })
})

const sitemap = matches(read('sitemap.xml'), /<loc>([^<]+)<\/loc>/g)
const expected = INDEXABLE_ROUTES.map((route) => getCanonicalUrl(route.path))
check(new Set(sitemap).size === sitemap.length, 'sitemap.xml lists a URL twice')
expected.filter((url) => !sitemap.includes(url)).forEach((url) => errors.push(`sitemap.xml misses ${url}`))
sitemap.filter((url) => !expected.includes(url)).forEach((url) => errors.push(`sitemap.xml has unexpected ${url}`))

const blocked = matches(read('robots.txt'), /^Disallow:\s*(\S+)/gm)
INDEXABLE_ROUTES.forEach((route) => {
  const rule = blocked.find((prefix) => route.path.startsWith(prefix))
  check(!rule, `robots.txt blocks ${route.path} with "Disallow: ${rule}"`)
})

check(read('app.html').includes('noindex'), 'app.html, the shell for private and unknown URLs, must be noindex')
const llms = read('llms.txt')
CONTENT_ROUTES.forEach((route) => {
  check(llms.includes(`(${getCanonicalUrl(route.path)})`), `llms.txt misses ${route.path}`)
  read(`${route.path.slice(1)}.md`)
})
read('llms-full.txt')

// The guides moved to the docs site: their old addresses must keep leading there.
DOCS_GUIDES.forEach((guide) => {
  const oldPath = `/documentation/${guide.path.split('/').pop()}`
  ;[oldPath, `${oldPath}.md`].forEach((from) => {
    const rule = findRule(from)
    check(rule?.to === guide.path && rule.status === '301', `public/_redirects must send ${from} to ${guide.path}`)
  })
  check(llms.includes(`(${guide.path})`), `llms.txt misses ${guide.path}`)
})

const appRoutes = matches(fs.readFileSync(path.join(ROOT, 'src/AppRoutes.tsx'), 'utf8'), /<Route path="(\/[^"]*)"/g)
new Set(appRoutes).forEach((route) => {
  const sample = route.replace(/\/\*$/, '').replace(/:\w+/g, 'example') || '/'
  const isPage = pages.has(sample) || pages.has(sample.toLowerCase())
  check(isPage || isReachable(sample), `public/_redirects has no rule for app route ${route}, so it answers 404`)
})

// A catch-all with status 200 would make every app route pass the check above
// and turn unknown URLs back into soft 404s.
const fallback = findRule('/unknown-url-for-discoverability-check')
check(
  fallback?.to === '/app.html' && fallback.status === '404',
  `public/_redirects must send unknown URLs to /app.html with status 404, found "${
    fallback ? `${fallback.from} ${fallback.to} ${fallback.status}` : 'no rule'
  }"`,
)

if (errors.length > 0) {
  console.error(`[discoverability] ${errors.length} problem(s):\n${errors.map((error) => `  - ${error}`).join('\n')}`)
  process.exit(1)
}
console.log(`[discoverability] ${pages.size} pages passed`)
