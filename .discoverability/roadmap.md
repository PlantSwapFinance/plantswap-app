# Discoverability roadmap: PlantSwap

Updated 2026-12-23. Mode: run.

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

## Next

| Skill | Why | Blocked by |
| --- | --- | --- |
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
| api-discoverability | No public API |

## Needs an owner decision

- Fix or remove the donation form and the NFT market. Both stay out of the index until then.
- Whether to commission an audit. The risks page says that no audit is published.
