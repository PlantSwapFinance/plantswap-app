import type { ContentRoute, DocsGuide } from './types'

// Metadata only: PageMeta loads this file on every page, so the text of the pages stays in the lazy chunks.
export const CONTENT_ROUTES: ContentRoute[] = [
  {
    path: '/plant-token',
    name: 'PLANT token',
    heading: 'PLANT token',
    title: 'PLANT Token: Contract Address, Supply and Uses',
    description:
      'PLANT is the BEP-20 token of PlantSwap on BNB Smart Chain. Find the contract address, supply, emission rate, burns, uses and how to add it to a wallet.',
    group: 'reference',
    updated: '2026-12-23',
  },
  {
    path: '/documentation/contracts',
    name: 'Smart contract addresses',
    heading: 'PlantSwap smart contract addresses',
    title: 'Smart Contract Addresses on BNB Smart Chain',
    description:
      'Every PlantSwap contract and wallet the app uses on BNB Smart Chain: PLANT, MasterGardener, gardens, farms, NFTs, fund and burn wallets, with BscScan links.',
    group: 'reference',
    updated: '2026-12-23',
  },
  {
    path: '/documentation/gas-fees',
    name: 'BNB Smart Chain gas fees',
    heading: 'BNB Smart Chain gas fees for swaps, staking and farming',
    title: 'BSC Gas Fees: Swap, Stake and Farm Costs',
    description:
      'Measured gas for a swap, approval, stake, harvest and liquidity deposit on BNB Smart Chain, the fee in BNB, and how much BNB to keep in your wallet.',
    group: 'reference',
    updated: '2026-12-25',
  },
  {
    path: '/documentation/developers',
    name: 'Developer reference',
    heading: 'PlantSwap developer reference',
    title: 'Developer Docs: Swap Links and Contract Reads',
    description:
      'Link to a prefilled PlantSwap swap, read farm and garden data with ethers, look up MasterGardener pool IDs, and get the documentation as Markdown.',
    group: 'reference',
    updated: '2026-12-25',
  },
  {
    path: '/documentation/glossary',
    name: 'DeFi glossary',
    heading: 'PlantSwap and DeFi glossary',
    title: 'DeFi Glossary: PlantSwap and BSC Terms',
    description:
      'Short definitions of the DeFi terms used on PlantSwap, from allocation points and AMM to slippage, LP tokens, vertical gardens and impermanent loss.',
    group: 'reference',
    updated: '2026-12-23',
  },
  {
    path: '/tools/impermanent-loss-calculator',
    name: 'Impermanent loss calculator',
    heading: 'Impermanent loss calculator',
    title: 'Impermanent Loss Calculator for 50/50 Pools',
    description:
      'Calculate impermanent loss for a 50/50 liquidity pool from the price change of each token. Includes the formula, a reference table and a worked example.',
    group: 'tool',
    updated: '2026-12-23',
  },
  {
    path: '/tools/apr-to-apy-calculator',
    name: 'APR to APY calculator',
    heading: 'APR to APY calculator',
    title: 'APR to APY Calculator for Staking and Farming',
    description:
      'Convert APR to APY for daily, weekly or monthly compounding, and see how a staking balance would grow. Includes the formula and a conversion table.',
    group: 'tool',
    updated: '2026-12-23',
  },
  {
    path: '/tools/price-impact-calculator',
    name: 'Price impact calculator',
    heading: 'Price impact and slippage calculator',
    title: 'Price Impact and Slippage Calculator',
    description:
      'Calculate the price impact, minimum received and largest sensible trade for a constant product pool such as PancakeSwap V2. With formula and table.',
    group: 'tool',
    updated: '2026-12-25',
  },
  {
    path: '/tools/yield-farming-calculator',
    name: 'Yield farming calculator',
    heading: 'Yield farming calculator',
    title: 'Yield Farming Calculator: Rewards vs Loss',
    description:
      'Compare farm rewards with impermanent loss: enter a deposit, an APR and price changes to see the result against holding and the days to break even.',
    group: 'tool',
    updated: '2026-12-25',
  },
]

export const DOCS_GUIDES_URL = 'https://docs.plantswap.finance/guides'

/** The step-by-step guides, published by docs/ in plantswap-monorepo. public/_redirects sends their old addresses there. */
export const DOCS_GUIDES: DocsGuide[] = [
  {
    path: `${DOCS_GUIDES_URL}/add-bnb-smart-chain-to-metamask`,
    name: 'Add BNB Smart Chain to MetaMask',
    description:
      'Add BNB Smart Chain to MetaMask in one click or by hand: RPC URL, chain ID 56, currency symbol and block explorer, plus fixes for a wrong network.',
  },
  {
    path: `${DOCS_GUIDES_URL}/how-to-swap-tokens`,
    name: 'Swap tokens',
    description:
      'Swap BEP-20 tokens step by step with PlantSwap: approvals, slippage, price impact, the 0.25% pair fee and how the PancakeSwap V2 router is used.',
  },
  {
    path: `${DOCS_GUIDES_URL}/how-to-add-liquidity`,
    name: 'Add and remove liquidity',
    description:
      'Add two tokens to a PancakeSwap V2 pair through PlantSwap, receive LP tokens, and withdraw them later. Includes what LP tokens earn and the main risk.',
  },
  {
    path: `${DOCS_GUIDES_URL}/how-to-stake-plant`,
    name: 'Stake PLANT',
    description:
      'Stake PLANT in the PlantSwap Garden to earn more PLANT. Steps, fees, how to harvest and unstake, and how the reward share is set on-chain.',
  },
  {
    path: `${DOCS_GUIDES_URL}/how-to-farm-plant`,
    name: 'Farm PLANT with LP tokens',
    description:
      'Yield farming on PlantSwap step by step: get PLANT-BNB LP tokens, stake them, harvest PLANT and unstake. See which farms earn rewards today.',
  },
  {
    path: `${DOCS_GUIDES_URL}/gardens-vs-farms`,
    name: 'Gardens vs farms',
    description:
      'Compare the ways to earn PLANT on PlantSwap: what you deposit, what you earn, deposit fees, impermanent loss and share of rewards for each product.',
  },
  {
    path: `${DOCS_GUIDES_URL}/how-to-buy-plant`,
    name: 'Buy PLANT',
    description:
      'Buy PLANT with BNB on Swap or with a stablecoin in the fixed price sale. Steps, contract address to check, and how far an order moves the price.',
  },
  {
    path: `${DOCS_GUIDES_URL}/plantswap-vs-pancakeswap`,
    name: 'PlantSwap vs PancakeSwap',
    description:
      'PlantSwap sends swaps to PancakeSwap V2 and adds PLANT rewards and a tree fund. Compare liquidity, fees, tokens and networks, and see which to use.',
  },
  {
    path: `${DOCS_GUIDES_URL}/withdraw-old-deposits`,
    name: 'Withdraw old deposits',
    description:
      'Staked on PlantSwap in 2021? Find tokens left in finished farms, gardens and pools, check your stake on BscScan by pool ID, and withdraw them.',
  },
  {
    path: `${DOCS_GUIDES_URL}/swap-failed`,
    name: 'Fix a failed swap',
    description:
      'Fix INSUFFICIENT_OUTPUT_AMOUNT, EXPIRED, TRANSFER_FROM_FAILED, Pancake: K, price impact too high and out-of-gas errors when swapping on BNB Smart Chain.',
  },
  {
    path: `${DOCS_GUIDES_URL}/defi-risks`,
    name: 'Risks and safety',
    description:
      'What can go wrong when you swap, stake or farm on PlantSwap: contract owner powers, PLANT inflation, impermanent loss, approvals and phishing.',
  },
  {
    path: `${DOCS_GUIDES_URL}/revoke-token-approvals`,
    name: 'Revoke token approvals',
    description:
      'Remove BEP-20 approvals with BscScan step by step. See which contracts PlantSwap asks you to approve and what revoking does to staked tokens.',
  },
  {
    path: `${DOCS_GUIDES_URL}/check-a-token`,
    name: 'Check a token before you buy',
    description:
      'Five checks on BscScan before you buy a BEP-20 token: address, verified code, owner powers, sales and liquidity. With PLANT as a worked example.',
  },
]

export const CONTENT_GROUPS: { id: string; group: ContentRoute['group']; heading: string }[] = [
  { id: 'reference', group: 'reference', heading: 'Reference' },
  { id: 'calculators', group: 'tool', heading: 'Free calculators' },
]

export const getContentRoute = (path: string): ContentRoute | undefined =>
  CONTENT_ROUTES.find((route) => route.path === path)

export const getDocsGuide = (path: string): DocsGuide | undefined => DOCS_GUIDES.find((guide) => guide.path === path)
