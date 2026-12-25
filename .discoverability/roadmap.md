# Discoverability roadmap: PlantSwap

Updated 2026-12-25. Mode: run.

## Done

| Skill | Evidence | Pages or fixes | Potential | Confidence | Effort |
| --- | --- | --- | --- | --- | --- |
| content-extractability, rendering-optimization | Most of the 18 prerendered pages held one sentence | 14 app pages explained, roadmap lists in HTML | 3 | 3 | 2 |
| how-to-pages | Six short sections on one page served every task | 5 guides | 2 | 1 | 2 |
| troubleshooting-pages | Router errors in the app had no explanation | 1 page, 8 messages | 2 | 1 | 1 |
| comparison-pages | Gardens, farms, vertical gardens and pools are easy to confuse | 1 page | 2 | 1 | 1 |
| entity-pages, reference-tables | PLANT and the contracts had no page | 2 pages | 3 | 2 | 1 |
| glossary-pages | Product terms are not defined anywhere | 1 page, 25 terms | 1 | 1 | 1 |
| calculator-generation | Impermanent loss is the main farming risk | 2 calculators | 2 | 1 | 2 |
| trust-signals | Owner powers, inflation and missing audit were not stated | 1 page | 2 | 1 | 1 |
| indexability | Unknown URLs answered 200; /vote was blocked; /market and /foundation/donate are not functional | 404 fallback, 2 pages added, 2 removed | 2 | 3 | 1 |
| machine-readable-content, llms-txt | Backlog item | 13 Markdown files, llms-full.txt | 1 | 1 | 1 |
| internal-linking | 8 links went to docs.plantswap.finance, which does not resolve | 8 links, footer and menu | 2 | 3 | 1 |
| discoverability-regression | Prerender only checked titles | build-time check | 2 | 2 | 1 |
| entity-disambiguation | Brand searches return other projects named PlantSwap | /project, Organization data on the home page, token data on /plant-token, llms.txt | 3 | 2 | 1 |
| how-to-pages | Buying, leaving old contracts, approvals and token checks had no page | 4 guides | 3 | 1 | 2 |
| comparison-pages | The app routes through PancakeSwap and never said how it differs | 1 page | 2 | 1 | 1 |
| reference-tables, api-discoverability | Gas costs and developer entry points were undocumented | 2 pages | 2 | 1 | 1 |
| calculator-generation, data-visualization | Price impact and farming against holding are the next questions after impermanent loss | 2 calculators, 3 images | 2 | 1 | 2 |
| trust-signals | The risks page understated what a vertical garden admin can do | 1 correction, fund flow and balances | 3 | 3 | 1 |
| metadata-optimization | App and project pages all shared one generic image | 6 share images | 1 | 3 | 1 |

## Next

| Skill | Why | Blocked by |
| --- | --- | --- |
| Listings on token and DeFi directories | No CoinGecko, CoinMarketCap, DappRadar or DefiLlama listing was found, and assistants lean on them to identify a project | Owner accounts and forms |
| Measurement baseline | Nothing here is measured | Search Console and Bing access |
| core-web-vitals | The main bundle is large; no field data | Field data |
| content-decay | Allocations and fees change by vote | Run `yarn content:snapshot` after each vote, then review the guides |

## Later, when data supports it

| Skill | Condition |
| --- | --- |
| content-gap-analysis, keyword-cannibalization | Query exports |
| international-seo | Maintained translations of the guides on their own URLs |
| feed-generation | A regular news or changelog cadence |
| video-seo | A walkthrough video owned by the project |

## Not applicable

| Skill | Why not |
| --- | --- |
| location-pages | Nothing is specific to a place |
| combination-pages, attribute-pages, category-pages, listicle-pages | Too few live farms and gardens to fill pages |
| alternative-pages | PlantSwap uses PancakeSwap liquidity, so it is not an independent alternative |

## Needs an owner decision

- Confirm that the other projects named PlantSwap are unaffiliated, as `/project` says.
- Fill in the description, website and topics of the GitHub repositories. They are empty.
- The burn log lists 14,815 PLANT, and the burn address holds 35,687. Complete the log or say it is partial.
- Fix or remove the NFT market. It stays out of the index until then.
- Whether to commission an audit. The risks page says that no audit is published.
