# PlantSwap discoverability review

Production was serving 17 sitemap URLs. `/documentation` returned the generic app shell and was blocked in robots.txt. The fund and project pages already had HTML summaries, but the fund summary had no primary-source transaction or wallet links and the project answer attributed funding to every transaction.

Netlify redirects the legacy mixed-case routes for Vertical Gardens, Collectibles Farms, and Development Fund to lowercase. The sitemap, canonical tags, and navigation now point to the lowercase destinations.

This change brings the sitemap to 18 public URLs. The documentation exposes six guide sections with stable anchor links, network settings, and contract sources. The project answers distinguish swaps, pools, farms, and Snapshot voting. The fund page explains the destination of each share and links directly to the wallet and historical transaction records.

The production build supplies one canonical, one title, a description, a robots directive, and parseable JSON-LD for each sitemap entry. The generic app shell carries noindex and no canonical. Dynamic routes remain available through React. Unknown URLs still return the fallback HTTP 200 with the noindex directive.

After deployment, verify the initial response, sitemap, robots and llms.txt at the production origin. Track indexed pages, impressions and clicks by intent, and AI referrals by landing page. Rankings and referral impact have not been measured.
