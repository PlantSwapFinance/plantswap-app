# Website discoverability: PlantSwap

**Stack:** React and Vite SPA, prerendered (Netlify). **Data:** token, farms, gardens, fund wallets, votes. **Mode:** run.

## Where the site stands

- Technical: clean. All 32 live URLs answered 200 with the right canonical and one H1. Unknown URLs answer 404. AI crawlers are allowed.
- Content: 41 indexable pages after this round, up from 32. Each owns one intent.
- Brand: the main gap. Searches for the name returned other projects called PlantSwap, not this site.
- Measurement: none. There is no Search Console, Bing or log data, so no ranking or citation claim can be made.

## Shipped

| Group | Change |
| --- | --- |
| Brand | `/project` explains what PlantSwap is, its history and what else shares the name. The home page's Organization data, the token data on `/plant-token` and `llms.txt` say the same. |
| Trust | `/developmentfund` shows the money flow, dated balances and how to verify them. The risks page now says that a vertical garden admin can withdraw staked tokens. |
| Guides | Buy PLANT, PlantSwap and PancakeSwap compared, withdraw old deposits, revoke approvals, check a token |
| References | Gas fees measured with `eth_estimateGas`, developer reference |
| Calculators | Price impact and slippage, yield farming against holding |
| Images | 2 charts, 1 diagram, 6 share images |
| Guard | The build fails when an image in the text is missing or has no useful alt text |

## Needs your decision

See the end of [roadmap.md](../roadmap.md).

## How we will know it worked

- Search Console: impressions for "plantswap", "plantswap finance" and "PLANT token", and pages indexed out of 41
- The first results for "what is PlantSwap" in search and in AI assistants, checked by hand each month
- Referrals from chatgpt.com, perplexity.ai, claude.ai, copilot.microsoft.com and gemini.google.com
