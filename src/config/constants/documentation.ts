export const DOCUMENTATION_TITLE = 'PlantSwap documentation'
export const DOCUMENTATION_INTRO = 'Set up your wallet on BNB Smart Chain, then swap, stake, farm and vote.'

export const NETWORK_SETUP = 'Add BNB Smart Chain to your wallet using these settings, then connect to PlantSwap.'

export const NETWORK_SETTINGS = [
  ['Network name', 'BNB Smart Chain'],
  ['RPC URL', 'https://bsc-dataseed.bnbchain.org'],
  ['Chain ID', '56'],
  ['Currency symbol', 'BNB'],
  ['Block explorer', 'https://bscscan.com'],
]

export const DOCUMENTATION_SECTIONS = [
  {
    id: 'connect-wallet',
    title: 'Connect your wallet',
    answer:
      'PlantSwap runs on BNB Smart Chain (BSC). Use a BSC-compatible wallet such as MetaMask and keep BNB in the wallet to pay network fees.',
    links: [
      { label: 'Wallet setup guide', href: 'https://docs.plantswap.finance/guides/add-bnb-smart-chain-to-metamask' },
      { label: 'Download MetaMask', href: 'https://metamask.io/download/' },
    ],
  },
  {
    id: 'swap',
    title: 'Swap tokens',
    answer:
      'On PlantSwap Swap, choose the token to spend and the token to receive. Enter an amount, review the quote and fees, then confirm the swap in your wallet.',
    links: [
      { label: 'Swap guide', href: 'https://docs.plantswap.finance/guides/how-to-swap-tokens' },
      { label: 'Buy PLANT', href: 'https://docs.plantswap.finance/guides/how-to-buy-plant' },
      { label: 'Fix a failed swap', href: 'https://docs.plantswap.finance/guides/swap-failed' },
      { label: 'Go to Swap', href: '/swap' },
    ],
  },
  {
    id: 'stake-and-farm',
    title: 'Stake and farm PLANT',
    answer:
      'In PlantSwap Gardens you stake PLANT directly. In PlantSwap Farms you stake liquidity provider (LP) tokens after adding liquidity. Check each garden or farm for accepted tokens, APR, and any deposit fee.',
    links: [
      { label: 'Staking guide', href: 'https://docs.plantswap.finance/guides/how-to-stake-plant' },
      { label: 'Farming guide', href: 'https://docs.plantswap.finance/guides/how-to-farm-plant' },
      { label: 'Go to Gardens', href: '/gardens' },
      { label: 'Go to Farms', href: '/farms' },
    ],
  },
  {
    id: 'vote',
    title: 'Vote on governance',
    answer:
      'Browse PlantSwap proposals on the Vote page and cast votes on Snapshot. Check the proposal for the voting period and the rules that determine voting power.',
    links: [
      { label: 'Go to Vote', href: '/vote' },
      { label: 'PlantSwap on Snapshot', href: 'https://snapshot.box/#/s:plantswap.eth' },
    ],
  },
  {
    id: 'developers',
    title: 'Contracts and developer resources',
    answer: 'PlantSwap publishes the source code for its BNB Smart Chain contracts and frontend on GitHub.',
    links: [
      { label: 'Developer reference', href: '/documentation/developers' },
      { label: 'Contract addresses', href: '/documentation/contracts' },
      { label: 'Smart contracts on GitHub', href: 'https://github.com/PlantSwapFinance/plantswapfinance-contracts' },
      { label: 'All PlantSwap repositories', href: 'https://github.com/PlantSwapFinance' },
    ],
  },
  {
    id: 'help',
    title: 'Get help',
    answer: 'Contact PlantSwap for help with wallet setup or with a step in these guides.',
    links: [
      { label: 'Contact us', href: '/contact-us' },
      { label: 'Withdraw old deposits', href: 'https://docs.plantswap.finance/guides/withdraw-old-deposits' },
    ],
  },
]
