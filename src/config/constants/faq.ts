import { FUND_SPLIT_ANSWER } from './fundContent'

export const PROJECT_FAQ = [
  {
    id: 'what-is-plantswap',
    question: 'What is PlantSwap?',
    answer:
      'PlantSwap is a decentralized finance (DeFi) app on BNB Smart Chain (BSC). Users can swap tokens, stake PLANT in gardens, farm with liquidity provider tokens, and vote on governance proposals. It is not an app for trading houseplants.',
    link: { label: 'PlantSwap documentation', href: '/documentation' },
  },
  {
    id: 'stake-or-farm',
    question: 'What is the difference between staking and farming on PlantSwap?',
    answer:
      'In PlantSwap Gardens, users stake PLANT directly. In PlantSwap Farms, users stake liquidity provider (LP) tokens after adding liquidity.',
    link: {
      label: 'Gardens, farms and vertical gardens compared',
      href: 'https://docs.plantswap.finance/guides/gardens-vs-farms',
    },
  },
  {
    id: 'development-fund',
    question: 'How is the PlantSwap Development Fund split?',
    answer: FUND_SPLIT_ANSWER,
    link: { label: 'Development Fund allocation and transaction links', href: '/developmentfund#fund-split' },
  },
  {
    id: 'governance',
    question: 'Where can I vote on PlantSwap proposals?',
    answer:
      'The PlantSwap Vote page lists proposals. Voting takes place on Snapshot, where each proposal describes its voting period and eligibility.',
    link: { label: 'How PlantSwap voting works', href: '/vote' },
  },
  {
    id: 'plant-contract',
    question: 'What is the PLANT contract address?',
    answer:
      'The PLANT contract address on BNB Smart Chain is 0x58BA5Bd8872ec18BD360a9592149daed2fC57c69. Compare the full address before you buy or import the token.',
    link: { label: 'PLANT token facts', href: '/plant-token' },
  },
  {
    id: 'swap-fee',
    question: 'What fee does PlantSwap charge on swaps?',
    answer:
      'PlantSwap adds no swap fee of its own. Swaps go through PancakeSwap V2 pairs, which charge 0.25% for each pair on the route. You also pay gas in BNB.',
    link: { label: 'What a swap costs', href: 'https://docs.plantswap.finance/guides/how-to-swap-tokens#fees' },
  },
]
