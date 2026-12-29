# PlantSwap discoverability profile

Updated 2026-12-25.

[PlantSwap](https://plantswap.finance/) is a React and Vite DeFi app for BNB Smart Chain users. It supports token swaps through PancakeSwap V2 liquidity, single-token staking (gardens), liquidity farming, NFTs and Snapshot voting. The Development Fund page documents allocations and links to historical donations.

The name is shared with other projects: houseplant trading apps and sites, NFT collections, and a PLANT token on Polygon. On December 25, 2026, searches for the brand returned those and not this site. `/project` and the Organization data say which one this is.

## Stack and rendering

Netlify runs `yarn build`: Vite builds the SPA, then scripts write the sitemap, the prerendered pages and the checks. Indexable routes get their own first-response HTML. React renders live wallet, market and chain data. The app translates the UI on the same URLs; editorial pages are English only.

- Routes and metadata: `src/config/constants/meta.ts` (`INDEXABLE_ROUTES`)
- Page text: `src/config/content/` (guides, reference, tools, text under app pages). The app, the HTML, the Markdown files, JSON-LD and llms-full.txt all read it.
- On-chain figures in the text: `src/config/content/snapshot.json`, refreshed with `yarn content:snapshot`
- Charts in the text: `public/images/charts/`, drawn from the calculators with `yarn content:charts`
- Share images: `public/images/og/`, 1200×630 PNG
- Checks: `yarn discoverability:check`, part of `yarn build`

## Route map

28 indexable URLs: 19 app and project pages, 4 references, 5 calculators. The 13 guides are on docs.plantswap.finance, built from `docs/` in plantswap-monorepo. `/market` is noindex until its feature works. Wallet, liquidity, team, proposal and dashboard routes use the noindex shell. Unknown URLs answer 404.

## Data sources

Farm, garden, pool, vertical garden, NFT and token configuration in `src/config/constants`, contract state on BNB Smart Chain, 11 closed Snapshot proposals, 4 donation records. There are too few entities for programmatic pages: 1 farm of 4 pays rewards.

## Measurement

First Search Console figures, November 30 to December 27, 2026: about 60 impressions and no click on the top pages. See the report of December 28. Bing Webmaster and server logs were not available.
