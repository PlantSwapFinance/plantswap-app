# Metadata optimization: PlantSwap

**Applicable:** yes, on the docs site. **Mode:** implement.

## What Search Console shows

November 30 to December 27, 2026, from the owner's screens:

| Page | Impressions | Clicks |
| --- | --- | --- |
| /documentation/add-bnb-smart-chain-to-metamask | 22 | 0 |
| / | 18 | 0 |
| /documentation/gas-fees | 5 | 0 |
| /farms | 3 | 0 |

| Query | Impressions |
| --- | --- |
| plantswap | 6 |
| plants+equity | 4 |
| plant swap | 3 |
| bsc gas price | 3 |
| plant token | 2 |
| bsc metamask, bsc gas fee calculator | 1 each |

The export has no positions. With this few impressions, no click is as likely to mean a low position as a weak title. Titles alone cannot be expected to fix it.

## Built

- **/documentation/gas-fees** answered "bsc gas price" with a dated table. It now reads the gas price from the network and calculates a fee. Title: "BSC Gas Fees: Swap, Stake and Farm Costs" -> "BSC Gas Price and Gas Fee Calculator".
- **docs.plantswap.finance** (plantswap-monorepo): 19 pages in 4 languages shared one description and had titles such as "Gas fees". Each of the 76 has its own now, with share tags. The build stops when a title or description is missing or used twice.
- **MetaMask guide**, now on the docs site: "Add BNB Smart Chain to MetaMask" -> "Add BSC to MetaMask: RPC URL and Chain ID 56".

## Left alone

- The home page, /farms and /plant-token titles already match their queries.
- "plants+equity", "plant+refinance" and "plant work nft" are not about PlantSwap.
- /market is noindex on purpose and will leave the results.

## Follow-ups

- Add docs.plantswap.finance to Search Console and submit its sitemap. A property for https://plantswap.finance only does not count the guides that moved there.
- Compare clicks and average position by page four weeks after the release.
