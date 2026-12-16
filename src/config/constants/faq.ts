import { FUND_SPLIT_ANSWER } from './fundContent'

export const PROJECT_FAQ = [
  {
    id: 'what-is-plantswap',
    question: 'What is PlantSwap?',
    answer:
      'PlantSwap is a decentralized finance (DeFi) app on BNB Smart Chain (BSC). Users can swap tokens, stake PLANT in pools, farm with liquidity provider tokens, and browse governance proposals.',
    link: { label: 'PlantSwap documentation', href: '/documentation' },
  },
  {
    id: 'stake-or-farm',
    question: 'What is the difference between staking and farming on PlantSwap?',
    answer:
      'In PlantSwap Pools, users stake PLANT directly. In PlantSwap Farms, users stake liquidity provider (LP) tokens after adding liquidity.',
    link: { label: 'Staking and farming guide', href: '/documentation#stake-and-farm' },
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
    link: { label: 'PlantSwap voting guide', href: '/documentation#vote' },
  },
]
