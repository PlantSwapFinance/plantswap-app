# PlantSwap discoverability roadmap

## Implemented in this change

| Priority | Work | Evidence and scope |
| --- | --- | --- |
| 1 | Technical SEO, robots, indexability, sitemap, metadata and canonicals | Production excluded the documentation and served a generic shell. Add one canonical route and make the shell carry an initial noindex directive. Generate the sitemap from the same route registry. |
| 2 | Rendering, AEO, GEO, extractability, citations and trust | Publish six documentation sections and four project answers as initial HTML. Expose the fund split, wallet, and four transaction links. Link to exact guide and fund sections. |
| 3 | Structured data and entity disambiguation | Share JSON-LD between build and browser. Identify PlantSwap and its site by stable IDs, match FAQ text to visible answers, and show the Foundation parent for Donate. |
| 4 | llms.txt and internal linking | Generate a curated directory pointing to the documentation, contracts, trading and funding sources. |
| 5 | Discoverability regression | Fail prerendering on missing metadata, case-insensitive route collisions, and duplicate titles. Validate build output against the route registry. |

Potential is unmeasured. The implementation prioritizes existing public content with an observed crawl blocker and verified sources over creating a larger index.

## Next after deployment

| Work | Evidence | Potential | Effort |
| --- | --- | --- | --- |
| Verify production discovery and set a baseline | Verify the 18 sitemap URLs and initial HTML after deployment. Compare indexed pages and impressions in Search Console and Bing Webmaster. | High | Low |
| HTTP 404s and legacy aliases | The generic Netlify rewrite returns HTTP 200 for unknown paths. It now emits noindex. An explicit route map or edge routing could return real 404s while preserving deep links. | Medium | Medium |
| AI crawler access | Verify public GET requests against deployed robots and any CDN rules. Existing user-agent policy applies. | Medium | Low |
| Markdown alternates and standalone guides | Six guide sections exist. Use search and support data to decide whether to publish Markdown or expand any section into a standalone guide. | Unmeasured | Medium |
| Content decay and coverage | Review stale routes such as Tree Token against project status. Review Google/Bing landing pages and AI referrers monthly once baseline data is available. | Unmeasured | Low |

## Skills evaluated for later

| Skills | Disposition and evidence |
| --- | --- |
| Crawlability, orphan-page detection, crawl-depth optimization | Covered by static navigation linking every indexable route from the homepage. |
| Breadcrumb optimization | Donate has a meaningful Foundation parent. Deeper proposals remain outside the indexable set. |
| FAQ pages, how-to pages, glossary pages, troubleshooting pages, conversational search, semantic coverage, topical authority, content-gap analysis, long-tail discovery | Potentially applicable. Existing guide and FAQ sections cover starting intents. Query and support exports would help prioritize distinct follow-up pages. |
| Search-intent mapping, keyword cannibalization, content consolidation | Registry seeded. Revisit after query data is available, especially for Pools, Gardens, and Farms. |
| Topic clusters, pillar pages, related content, semantic linking | Documentation serves as a small hub. Expand when there are enough substantial pages per topic. |
| Entity pages, category pages, attribute pages, combination pages, listicle pages, comparison pages, alternative pages, comparison tools | Configured assets and live market listings exist. Completeness, stable IDs for public detail pages, and comparative evidence need review before adding pages. |
| Use-case pages, problem-solution pages, audience pages, example pages, myth-busting pages | Start with evidence from documentation usage and support. The current public guide serves the common workflow. |
| Historical pages, feed generation | Roadmap and donation history exist. Assess publication cadence and unique demand first. |
| Statistics pages, original research, information gain, data visualization, reference tables, downloadable resources | Fund records, chain balances, and activity data could support summaries. Assess completeness and public aggregation first. |
| Calculator generation, converter generation, interactive tools, decision trees | Swap and farm views offer live quotes and reward information. Additional tools would need a verified source and a distinct task. |
| Core Web Vitals | No field measurements available. Measure public templates before tuning bundle or media performance. |
| Image SEO, video SEO | Project illustrations and one wallet tutorial embed exist. The guide owns the textual walkthrough. Review the video separately if there is demand for a watch page. |
| International SEO | UI translations share the same URLs. International indexing needs dedicated, maintained locale URLs. |
| Location pages | No geographic service inventory supports location-specific pages. |
| Internal search mining, zero-result analysis | No site-wide editorial query or 404 export was available. Market filters serve app flows. |
| Agent readiness, API discoverability | Wallet actions and serverless helpers exist. Neither defines a documented public API for discovery. |
