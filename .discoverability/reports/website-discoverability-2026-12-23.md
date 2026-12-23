# PlantSwap discoverability review, 2026-12-23

**Stack:** React and Vite, prerendered on Netlify. **Mode:** run.

## Findings

- 18 URLs were live. Most held one sentence in the first HTML response, so crawlers without JavaScript had little to quote.
- Several claims did not match the contracts. The pools ended on May 31, 2021, but the app, the FAQ and the documentation sent PLANT stakers there. Swap was described as PlantSwap's own low-fee AMM; it uses PancakeSwap V2.
- The donation form swaps to the sender's own wallet. The NFT market has no contract address configured.
- 8 links pointed at docs.plantswap.finance, which does not resolve.
- The Organization data and the X card used a handle that is not the project's own.
- Unknown URLs answered HTTP 200.

## Changes

- 13 new pages and an explanation under 14 app pages, all from one content source.
- 31 indexable URLs, from 18: 15 added, 2 removed.
- Figures are read from BNB Smart Chain and Snapshot, and show their date.
- HowTo, DefinedTermSet, TechArticle, WebApplication and FAQPage data that match the visible text.
- Markdown versions, llms-full.txt, and a 404 status for unknown URLs.
- A build check for titles, headings, canonicals, robots, JSON-LD, links, anchors, sitemap and redirects.

## Not verified

Rankings, indexing and AI citations are not measured. FAQ and HowTo markup is kept for machine reading; Google no longer shows rich results for them on most sites.

## How to tell whether it worked

- Weeks: the 13 new URLs are indexed in Search Console and Bing.
- Months: impressions and clicks per `pageType` in `intents.json`, and visits from AI assistants.
