import {
  FARMING_GAS,
  GAS_TABLE,
  PLANT_ADDRESS,
  POOL_IDS_TABLE,
  SNAPSHOT_DATE,
  addressLink,
  formatNumber,
  gasInBnb,
  snapshot,
  table,
} from './facts'
import contracts from '../constants/contracts'
import type { PageContent } from './types'

const { gasPriceGwei, gasUsed } = snapshot.gas
const MASTER_GARDENER = contracts.masterGardener[56]

/** Reference pages about the network and the contracts, for users and developers. */
export const NETWORK_REFERENCE: PageContent[] = [
  {
    path: '/documentation/gas-fees',
    tool: 'gas-fee',
    intro: `The gas price on BNB Smart Chain (BSC) was ${gasPriceGwei} gwei on ${SNAPSHOT_DATE}. At that price, a swap that uses ${formatNumber(gasUsed.swapFromBnb)} gas costs about ${gasInBnb(gasUsed.swapFromBnb)}. The calculator on this page reads the current gas price from the network and works out the fee of each action.`,
    sections: [
      {
        id: 'costs',
        heading: 'Gas used by each PlantSwap action',
        body: `${GAS_TABLE}

Measured on ${SNAPSHOT_DATE} by asking a BNB Smart Chain node to estimate each transaction against the live contracts, at a gas price of ${gasPriceGwei} gwei. A real transaction can use a little less or more: a route through two pairs costs more than one pair, and a first deposit costs more than a second one.`,
      },
      {
        id: 'formula',
        heading: 'How the fee is calculated',
        body: `\`fee in BNB = gas used × gas price in gwei ÷ 1,000,000,000\`

A swap that uses ${formatNumber(gasUsed.swapFromBnb)} gas at ${gasPriceGwei} gwei costs ${formatNumber(gasUsed.swapFromBnb)} × ${gasPriceGwei} ÷ 1,000,000,000 = ${gasInBnb(gasUsed.swapFromBnb)}. If the gas price doubles, so does the fee. The amount you trade does not change it.`,
      },
      {
        id: 'how-much-bnb',
        heading: 'How much BNB to keep',
        body: `Going from BNB to a staked PLANT-BNB position takes five transactions: a swap, two approvals, adding liquidity and staking. Together they use about ${formatNumber(FARMING_GAS)} gas, or ${gasInBnb(FARMING_GAS)} at ${gasPriceGwei} gwei.

Leaving also takes transactions, so do not spend your last BNB. A reserve of 0.001 BNB covered the whole round trip many times over at that price, and still leaves room if the gas price rises.`,
      },
      {
        id: 'failed',
        heading: 'Failed transactions still cost gas',
        body: 'The network charges for the work done before a transaction fails. Your tokens stay in the wallet, but the fee is not returned. See [why swaps fail](https://docs.plantswap.finance/guides/swap-failed). If the wallet warns that a transaction is likely to fail, cancel it and fix the cause first.',
      },
      {
        id: 'other-costs',
        heading: 'Gas is not the only cost',
        body: 'At these prices, gas is usually the smallest part. A swap also pays 0.25% to each pair, and a trade that is large next to the pool pays more through [price impact](/tools/price-impact-calculator). Some gardens take a [1% deposit fee](https://docs.plantswap.finance/guides/gardens-vs-farms).',
      },
    ],
    faq: [
      {
        question: 'What is the BSC gas price in gwei?',
        answer: `It was ${gasPriceGwei} gwei on ${SNAPSHOT_DATE}. It can change at any time, so the calculator on this page asks a BNB Smart Chain node for the current one.`,
      },
      {
        question: 'How much is 1 gwei in BNB?',
        answer:
          'One gwei is 0.000000001 BNB, a billionth of a BNB. Gas prices are given in gwei because the amounts are so small.',
      },
      {
        question: 'Can I pay BSC gas fees with PLANT, BUSD or USDT?',
        answer:
          'Not on PlantSwap. BNB Smart Chain takes fees in BNB. If you hold only other tokens, you need to receive some BNB on BNB Smart Chain first.',
      },
      {
        question: 'Why does my wallet show a higher fee than this page?',
        answer:
          'Wallets often show the maximum, using a gas limit above what the transaction needs. You are charged for the gas actually used. The gas price may also have changed since the date on this page.',
      },
    ],
    related: [
      'https://docs.plantswap.finance/guides/swap-failed',
      'https://docs.plantswap.finance/guides/how-to-swap-tokens',
      'https://docs.plantswap.finance/guides/how-to-farm-plant',
    ],
  },
  {
    path: '/documentation/developers',
    intro:
      'PlantSwap has no API key and no private API. You can link to a prefilled swap, read farm and garden data from the contracts on BNB Smart Chain, and get the documentation as Markdown. The contracts, the app and the UI components are public on GitHub.',
    sections: [
      {
        id: 'links',
        heading: 'Link to a prefilled swap',
        body: `Add parameters to \`https://plantswap.finance/swap\`:

${table(
  ['Parameter', 'Value', 'Example'],
  [
    ['`inputCurrency`', 'Token to sell: a BEP-20 address, or `BNB`', '`BNB`'],
    ['`outputCurrency`', 'Token to buy: a BEP-20 address, or `BNB`. Default: PLANT', `\`${PLANT_ADDRESS}\``],
    ['`exactAmount`', 'Amount, as a decimal number', '`0.05`'],
    ['`exactField`', '`input` (default) or `output`: which side the amount is for', '`input`'],
  ],
)}

Example, 0.05 BNB for PLANT:

\`\`\`text
https://plantswap.finance/swap?inputCurrency=BNB&outputCurrency=${PLANT_ADDRESS}&exactAmount=0.05
\`\`\`

The user still connects a wallet, reads the quote and confirms. A link cannot set the recipient or the slippage tolerance. For liquidity, use \`/add/{token}/{token}\`, for example [/add/BNB/${PLANT_ADDRESS}](/add/BNB/${PLANT_ADDRESS}).`,
      },
      {
        id: 'read',
        heading: 'Read farms and gardens',
        body: `Farms and gardens are pools of one contract, MasterGardener, at ${addressLink(MASTER_GARDENER)}.

${table(
  ['Function', 'Returns'],
  [
    ['`plantPerBlock()`', 'PLANT created per block, with 18 decimals'],
    ['`totalAllocPoint()`', 'Sum of the allocation points of every pool'],
    [
      '`poolInfo(pid)`',
      'Staked token, allocation points, last reward block, accumulated PLANT per share, deposit fee (100 = 1%)',
    ],
    ['`userInfo(pid, address)`', 'Amount staked by the address, and its reward debt'],
    ['`pendingPlant(pid, address)`', 'PLANT the address can harvest now'],
  ],
)}

With ethers v6:

\`\`\`js
import { Contract, JsonRpcProvider, formatEther } from 'ethers'

const provider = new JsonRpcProvider('https://bsc-dataseed.bnbchain.org', 56)
const masterGardener = new Contract(
  '${MASTER_GARDENER}',
  [
    'function pendingPlant(uint256 pid, address user) view returns (uint256)',
    'function userInfo(uint256 pid, address user) view returns (uint256 amount, uint256 rewardDebt)',
  ],
  provider,
)

const wallet = '0x...' // address to look up
const PLANT_GARDEN = 0
const { amount } = await masterGardener.userInfo(PLANT_GARDEN, wallet)
const pending = await masterGardener.pendingPlant(PLANT_GARDEN, wallet)
console.log(formatEther(amount), 'PLANT staked,', formatEther(pending), 'PLANT to harvest')
\`\`\``,
      },
      { id: 'pool-ids', heading: 'Pool IDs', body: POOL_IDS_TABLE },
      {
        id: 'apr',
        heading: 'Calculate an APR',
        body: `\`APR = PLANT per year for the pool × PLANT price ÷ value staked in the pool\`

PLANT per year for a pool is \`plantPerBlock × allocPoint ÷ totalAllocPoint × blocks per year\`. Measure the block time instead of assuming it: BNB Smart Chain averaged ${snapshot.blockTimeSeconds} seconds per block on ${SNAPSHOT_DATE}, and older code that assumes 3 seconds gives a result several times too low. The value staked is the pool’s token balance in MasterGardener times the price of that token.`,
      },
      {
        id: 'text',
        heading: 'Documentation as plain text',
        body: '- Add `.md` to the address of any reference or calculator page, such as [/plant-token.md](https://plantswap.finance/plant-token.md).\n- [llms.txt](https://plantswap.finance/llms.txt) lists the main pages, and [llms-full.txt](https://plantswap.finance/llms-full.txt) holds their full text. The step-by-step guides are on [docs.plantswap.finance](https://docs.plantswap.finance).\n- The [sitemap](https://plantswap.finance/sitemap.xml) lists every public page.',
      },
      {
        id: 'source',
        heading: 'Source code and packages',
        body: `- [Contracts and ABIs](https://github.com/PlantSwapFinance/plantswapfinance-contracts), in Solidity
- [The app](https://github.com/PlantSwapFinance/plantswap-app), in React and TypeScript
- [@plantswap/uikit](https://www.npmjs.com/package/@plantswap/uikit), the React components of the app, on npm

The site can only be shown in a frame by itself, so link to it instead of embedding it. Report a security problem through the [contact form](/contact-us).`,
      },
    ],
    faq: [
      {
        question: 'Does PlantSwap have a public API?',
        answer:
          'No. The data that matters is on BNB Smart Chain, and any BNB Smart Chain node can read it. The endpoints the site uses for itself are not documented and can change.',
      },
      {
        question: 'Is there a rate limit?',
        answer:
          'Not from PlantSwap. Public BNB Smart Chain nodes limit requests, and many refuse long event searches, so use your own node or a provider for heavy reading.',
      },
    ],
    related: ['/documentation/contracts', '/plant-token', '/documentation/gas-fees'],
  },
]
