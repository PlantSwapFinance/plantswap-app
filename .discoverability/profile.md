# PlantSwap discoverability profile

[PlantSwap](https://plantswap.finance/) is a React and Vite DeFi app for BNB Smart Chain users. It supports token swaps, staking, liquidity farming, and Snapshot voting. The Development Fund page documents allocations and links to historical donations.

Netlify runs `yarn build`. Vite builds the SPA, then the sitemap and prerender scripts read the public route registry. Static routes get their own first-response HTML. Other paths serve the client app shell. React renders live wallet, market, and chain data. The app translates the UI on the same URLs.

The intent registry lists the 18 public routes covered by this change. Other routes include wallet views, liquidity operations, marketplace actions, individual teams and proposals, and legacy aliases. Those routes use the fallback shell and stay outside the sitemap.

Editorial sources include six documentation sections, four project FAQs, and four donation records with Ethereum transaction links. Fund allocation comes from the same constants used by the fund split interface. On-chain data, market listings, and database-backed activity are dynamic. Their completeness for standalone discovery pages has not been measured.

Production already had a generated sitemap, prerendered summaries, robots.txt, llms.txt, JSON-LD, and analytics. Search Console, Bing Webmaster, server logs, and query exports were unavailable for this review.
