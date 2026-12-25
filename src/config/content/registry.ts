import type { ContentRoute } from './types'

// Metadata only: PageMeta loads this file on every page, so the text of the pages stays in the lazy chunks.
export const CONTENT_ROUTES: ContentRoute[] = [
  {
    path: '/documentation/add-bnb-smart-chain-to-metamask',
    name: 'Add BNB Smart Chain to MetaMask',
    heading: 'How to add BNB Smart Chain to MetaMask',
    title: 'Add BNB Smart Chain to MetaMask',
    description:
      'Add BNB Smart Chain to MetaMask in one click or by hand: RPC URL, chain ID 56, currency symbol and block explorer, plus fixes for a wrong network.',
    group: 'guide',
    updated: '2026-12-23',
  },
  {
    path: '/documentation/how-to-swap-tokens',
    name: 'Swap tokens',
    heading: 'How to swap tokens on BNB Smart Chain',
    title: 'How to Swap Tokens on BNB Smart Chain',
    description:
      'Swap BEP-20 tokens step by step with PlantSwap: approvals, slippage, price impact, the 0.25% pair fee and how the PancakeSwap V2 router is used.',
    group: 'guide',
    updated: '2026-12-23',
  },
  {
    path: '/documentation/how-to-add-liquidity',
    name: 'Add and remove liquidity',
    heading: 'How to add and remove liquidity',
    title: 'How to Add and Remove Liquidity on BSC',
    description:
      'Add two tokens to a PancakeSwap V2 pair through PlantSwap, receive LP tokens, and withdraw them later. Includes what LP tokens earn and the main risk.',
    group: 'guide',
    updated: '2026-12-23',
  },
  {
    path: '/documentation/how-to-stake-plant',
    name: 'Stake PLANT',
    heading: 'How to stake PLANT',
    title: 'How to Stake PLANT in the Garden',
    description:
      'Stake PLANT in the PlantSwap Garden to earn more PLANT. Steps, fees, how to harvest and unstake, and how the reward share is set on-chain.',
    group: 'guide',
    updated: '2026-12-23',
  },
  {
    path: '/documentation/how-to-farm-plant',
    name: 'Farm PLANT with LP tokens',
    heading: 'How to farm PLANT with LP tokens',
    title: 'How to Farm PLANT with PLANT-BNB LP Tokens',
    description:
      'Yield farming on PlantSwap step by step: get PLANT-BNB LP tokens, stake them, harvest PLANT and unstake. See which farms earn rewards today.',
    group: 'guide',
    updated: '2026-12-23',
  },
  {
    path: '/documentation/gardens-vs-farms',
    name: 'Gardens vs farms',
    heading: 'Gardens vs farms vs vertical gardens',
    title: 'Gardens vs Farms vs Vertical Gardens',
    description:
      'Compare the ways to earn PLANT on PlantSwap: what you deposit, what you earn, deposit fees, impermanent loss and share of rewards for each product.',
    group: 'guide',
    updated: '2026-12-23',
  },
  {
    path: '/documentation/how-to-buy-plant',
    name: 'Buy PLANT',
    heading: 'How to buy PLANT',
    title: 'How to Buy PLANT on BNB Smart Chain',
    description:
      'Buy PLANT with BNB on Swap or with a stablecoin in the fixed price sale. Steps, contract address to check, and how far an order moves the price.',
    group: 'guide',
    updated: '2026-12-25',
  },
  {
    path: '/documentation/plantswap-vs-pancakeswap',
    name: 'PlantSwap vs PancakeSwap',
    heading: 'PlantSwap vs PancakeSwap',
    title: 'PlantSwap vs PancakeSwap: What Differs',
    description:
      'PlantSwap sends swaps to PancakeSwap V2 and adds PLANT rewards and a tree fund. Compare liquidity, fees, tokens and networks, and see which to use.',
    group: 'guide',
    updated: '2026-12-25',
  },
  {
    path: '/documentation/withdraw-old-deposits',
    name: 'Withdraw old deposits',
    heading: 'How to find and withdraw old PlantSwap deposits',
    title: 'Find and Withdraw Old PlantSwap Deposits',
    description:
      'Staked on PlantSwap in 2021? Find tokens left in finished farms, gardens and pools, check your stake on BscScan by pool ID, and withdraw them.',
    group: 'guide',
    updated: '2026-12-25',
  },
  {
    path: '/documentation/swap-failed',
    name: 'Fix a failed swap',
    heading: 'Why did my swap fail?',
    title: 'Why Did My Swap Fail? BSC Swap Errors Fixed',
    description:
      'Fix INSUFFICIENT_OUTPUT_AMOUNT, EXPIRED, TRANSFER_FROM_FAILED, Pancake: K, price impact too high and out-of-gas errors when swapping on BNB Smart Chain.',
    group: 'guide',
    updated: '2026-12-23',
  },
  {
    path: '/documentation/defi-risks',
    name: 'Risks and safety',
    heading: 'Risks of using PlantSwap, and how to check them',
    title: 'PlantSwap Risks and Safety Checks',
    description:
      'What can go wrong when you swap, stake or farm on PlantSwap: contract owner powers, PLANT inflation, impermanent loss, approvals and phishing.',
    group: 'guide',
    updated: '2026-12-23',
  },
  {
    path: '/documentation/revoke-token-approvals',
    name: 'Revoke token approvals',
    heading: 'How to revoke token approvals on BNB Smart Chain',
    title: 'How to Revoke Token Approvals on BSC',
    description:
      'Remove BEP-20 approvals with BscScan step by step. See which contracts PlantSwap asks you to approve and what revoking does to staked tokens.',
    group: 'guide',
    updated: '2026-12-25',
  },
  {
    path: '/documentation/check-a-token',
    name: 'Check a token before you buy',
    heading: 'How to check a BEP-20 token before you buy',
    title: 'How to Check a BSC Token Before You Buy',
    description:
      'Five checks on BscScan before you buy a BEP-20 token: address, verified code, owner powers, sales and liquidity. With PLANT as a worked example.',
    group: 'guide',
    updated: '2026-12-25',
  },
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

export const CONTENT_GROUPS: { id: string; group: ContentRoute['group']; heading: string }[] = [
  { id: 'guides', group: 'guide', heading: 'Guides' },
  { id: 'reference', group: 'reference', heading: 'Reference' },
  { id: 'calculators', group: 'tool', heading: 'Free calculators' },
]

export const getContentRoute = (path: string): ContentRoute | undefined =>
  CONTENT_ROUTES.find((route) => route.path === path)
