# PlantSwap discoverability profile

Updated 2026-12-23.

[PlantSwap](https://plantswap.finance/) is a React and Vite DeFi app for BNB Smart Chain users. It supports token swaps through PancakeSwap V2 liquidity, single-token staking (gardens), liquidity farming, NFTs and Snapshot voting. The Development Fund page documents allocations and links to historical donations.

## Stack and rendering

Netlify runs `yarn build`: Vite builds the SPA, then scripts write the sitemap, the prerendered pages and the checks. Indexable routes get their own first-response HTML. React renders live wallet, market and chain data. The app translates the UI on the same URLs; editorial pages are English only.

- Routes and metadata: `src/config/constants/meta.ts` (`INDEXABLE_ROUTES`)
- Page text: `src/config/content/` (guides, reference, tools, text under app pages). The app, the HTML, the Markdown files, JSON-LD and llms-full.txt all read it.
- On-chain figures in the text: `src/config/content/snapshot.json`, refreshed with `yarn content:snapshot`
- Checks: `yarn discoverability:check`, part of `yarn build`

## Route map

31 indexable URLs: 18 app and project pages, 8 guides, 3 references, 2 calculators. `/market` and `/foundation/donate` are noindex until their features work. Wallet, liquidity, team, proposal and dashboard routes use the noindex shell. Unknown URLs answer 404.

## Data sources

Farm, garden, pool, vertical garden, NFT and token configuration in `src/config/constants`, contract state on BNB Smart Chain, 11 closed Snapshot proposals, 4 donation records. There are too few entities for programmatic pages: 1 farm of 4 pays rewards.

## Measurement

Search Console, Bing Webmaster, server logs and query exports were not available. All potential estimates are unmeasured.
