import {
  PLANT_ADDRESS,
  PLANT_IMPACT_TABLE,
  POOL_IDS_TABLE,
  SNAPSHOT_DATE,
  VERTICAL_GARDENS_TABLE,
  addressLink,
  bscScan,
  formatNumber,
  snapshot,
  table,
} from './facts'
import contracts from '../constants/contracts'
import pools from '../constants/pools'
import type { PageContent } from './types'

const MASTER_GARDENER_URL = bscScan(contracts.masterGardener[56])
const { plantBnbPool, sale } = snapshot

/** Guides about PLANT and PlantSwap itself. */
export const PLANT_GUIDES: PageContent[] = [
  {
    path: '/documentation/how-to-buy-plant',
    intro: `You can buy PLANT in two places on PlantSwap: on [Swap](/swap?outputCurrency=${PLANT_ADDRESS}), at the market price, or from the Foundation’s [fixed price sale](/foundation/buy), with a stablecoin. Compare both before you buy, because the PLANT-BNB pool is small and a larger order moves the price.`,
    steps: {
      heading: 'Buy PLANT on Swap',
      items: [
        {
          name: 'Get BNB on BNB Smart Chain',
          text: 'Send BNB to a wallet you control and make sure it arrives on [BNB Smart Chain](/documentation/add-bnb-smart-chain-to-metamask), chain ID 56. Keep a little for gas.',
        },
        {
          name: 'Open Swap with PLANT selected',
          text: `Use [this link](/swap?outputCurrency=${PLANT_ADDRESS}), then connect your wallet.`,
        },
        {
          name: 'Check the token address',
          text: `The token you receive must be ${PLANT_ADDRESS}. Other tokens use the same name or symbol.`,
        },
        {
          name: 'Enter the amount and read the price impact',
          text: 'If the price impact is more than you accept, lower the amount or look at the fixed price sale.',
        },
        {
          name: 'Swap and confirm',
          text: 'Press **Swap** and confirm in the wallet. If PLANT does not show up, [import the token](/plant-token#add-to-wallet).',
        },
      ],
    },
    sections: [
      {
        id: 'compare',
        heading: 'Swap or fixed price sale',
        body: table(
          ['', 'Swap', 'Fixed price sale'],
          [
            ['You pay with', 'BNB or any BEP-20 token with a route', 'BUSD, USDT or USDC'],
            ['Price', 'Set by the pool, moves with each trade', 'Set by the Foundation, the same for any amount'],
            ['Fee', '0.25% per pair', 'None on top of the price'],
            ['Limit', 'The size of the pool', 'The PLANT left in the sale contract'],
            [
              `On ${SNAPSHOT_DATE}`,
              `${formatNumber(plantBnbPool.plant)} PLANT and ${plantBnbPool.bnb} BNB in the pool`,
              sale.open ? `Open at $${sale.priceUsd}, ${formatNumber(sale.stock)} PLANT left` : 'Closed',
            ],
            ['Where the money goes', 'To the other side of the trade', '45% trees, 45% burns, 10% operating costs'],
          ],
        ),
      },
      {
        id: 'price-impact',
        heading: 'How much a purchase moves the price',
        body: `This is what buying PLANT with BNB would have cost in price impact on ${SNAPSHOT_DATE}:

${PLANT_IMPACT_TABLE}

Selling works the same way in the other direction. PlantSwap asks for an extra confirmation from 10% and blocks swaps over 15% outside expert mode. Work out other amounts with the [price impact calculator](/tools/price-impact-calculator).`,
      },
      {
        id: 'after',
        heading: 'What to do with PLANT',
        body: '- **Stake it** in the [PLANT Garden](/documentation/how-to-stake-plant), with no lock and no deposit fee.\n- **Pair it with BNB** and [farm](/documentation/how-to-farm-plant), if you accept impermanent loss.\n- **Keep it in your wallet** to [vote](/vote). Staked PLANT does not count.\n\nPLANT has no maximum supply and trades in a small market. Read the [risks](/documentation/defi-risks) before you buy.',
      },
    ],
    faq: [
      {
        question: 'Can I buy PLANT with a credit card?',
        answer:
          'Not on PlantSwap. Buy BNB on an exchange or in a wallet that sells it, withdraw it to BNB Smart Chain, then swap it for PLANT.',
      },
      {
        question: 'Is there a minimum amount of PLANT to buy?',
        answer:
          'No minimum is set by PlantSwap. Because the network fee is a small fixed cost, a tiny first purchase is a cheap way to test the steps.',
      },
      {
        question: 'Is PLANT on Ethereum, Polygon or another network?',
        answer: `No. PlantSwap’s PLANT exists only on BNB Smart Chain, at ${PLANT_ADDRESS}. A PLANT token on another network belongs to someone else.`,
      },
    ],
    related: ['/plant-token', '/foundation/buy', '/tools/price-impact-calculator'],
  },
  {
    path: '/documentation/plantswap-vs-pancakeswap',
    intro:
      'PancakeSwap is an exchange with its own liquidity pools. PlantSwap is a smaller app on BNB Smart Chain that sends its swaps to PancakeSwap V2 and adds the PLANT token, PLANT rewards and a fund for tree planting. PlantSwap is not run by PancakeSwap.',
    sections: [
      {
        id: 'comparison',
        heading: 'Side by side',
        body: `${table(
          ['', 'PlantSwap', 'PancakeSwap'],
          [
            ['What it is', 'An app that uses PancakeSwap V2 pairs', 'The exchange that runs those pairs'],
            ['Liquidity for swaps', 'PancakeSwap V2 only', 'V2 and newer pool types, such as V3'],
            ['Networks', 'BNB Smart Chain', 'BNB Smart Chain and other networks'],
            ['Fee on a V2 swap', '0.25% per pair, nothing added', '0.25% per pair'],
            ['Token', '[PLANT](/plant-token)', 'CAKE'],
            ['Rewards', 'PLANT, in [gardens](/gardens) and [farms](/farms)', 'CAKE, in its own farms and pools'],
            ['Governance', '[Snapshot votes](/vote), 1 PLANT in a wallet is 1 vote', 'Its own voting, with CAKE'],
            [
              'Environmental funding',
              '45% of the [Development Fund](/developmentfund) is set aside for trees',
              'Not a stated purpose',
            ],
          ],
        )}

This comparison was written in December 2026. PancakeSwap changes more often than this page, so check its own documentation for its current products.`,
      },
      {
        id: 'which',
        heading: 'Which one to use',
        body: '- **You want PLANT, or rewards in PLANT:** PlantSwap. Its farms and gardens exist only here.\n- **You swap other tokens:** compare the quotes. PlantSwap uses V2 pairs only, so a trade can get a better price on PancakeSwap when the liquidity sits in newer pools.\n- **You already hold PancakeSwap V2 LP tokens for PLANT-BNB:** they are the same LP tokens. You can stake them in the [PLANT-BNB farm](/farms) without moving the liquidity.\n- **You trade on another network:** PancakeSwap or another exchange. PlantSwap runs on BNB Smart Chain only.',
      },
      {
        id: 'shared',
        heading: 'What the two share',
        body: `A swap on PlantSwap calls the PancakeSwap V2 router at ${addressLink('0x10ED43C718714eb63d5aA57B78B54704E256024E')}. Liquidity you add on PlantSwap goes into the PancakeSwap V2 pair and shows up on both sites. PlantSwap’s MasterGardener contract, which holds staked tokens and pays PLANT, is separate from PancakeSwap: ${addressLink(contracts.masterGardener[56])}.`,
      },
    ],
    faq: [
      {
        question: 'Is PlantSwap a fork of PancakeSwap?',
        answer:
          'Its app and its farming contracts follow the same model as PancakeSwap’s early versions. It has no exchange contracts of its own: swaps and liquidity use the original PancakeSwap V2 contracts.',
      },
      {
        question: 'Is it cheaper to swap on PlantSwap?',
        answer:
          'Not by itself. A V2 pair charges 0.25% on both sites and the network fee is about the same. The price can differ, because PancakeSwap can also use other pools.',
      },
    ],
    related: ['/documentation/how-to-swap-tokens', '/documentation/gardens-vs-farms', '/project'],
  },
  {
    path: '/documentation/withdraw-old-deposits',
    intro:
      'Tokens you staked on PlantSwap in 2021 are still in the contract that holds them, and you can withdraw them with the same wallet. Connect it, then look under **Finished** in Farms, Gardens, Vertical Gardens and Pools. There is no deadline in the farm and garden contract.',
    steps: {
      heading: 'Find and withdraw an old stake',
      items: [
        {
          name: 'Connect the wallet you used',
          text: 'The stake belongs to that address. If you moved to a new wallet, import the old one. Nobody at PlantSwap can move the stake to another address for you, and nobody should ask for your seed phrase.',
        },
        {
          name: 'Open the Finished tabs',
          text: 'Check [Farms](/farms), [Gardens](/gardens), [Vertical Gardens](/verticalgardens) and [Pools](/pools). In each one, choose **Finished** and turn on **Staked only**. Look at **Live** too: the PLANT Garden and the PLANT-BNB farm are still open.',
        },
        {
          name: 'Unstake',
          text: 'Open the card, unstake the full amount and confirm. Rewards that are still owed are paid in the same transaction. You need a little BNB for gas.',
        },
        {
          name: 'Turn LP tokens back into two tokens',
          text: 'If you unstaked LP tokens, [remove the liquidity](/documentation/how-to-add-liquidity#remove) to get the two tokens back.',
        },
      ],
    },
    sections: [
      {
        id: 'where',
        heading: 'Where old deposits can be',
        body: table(
          ['What you did', 'Where to look', 'Pays PLANT now'],
          [
            ['Staked PLANT, BUSD or CAKE in a **Pool**', '[Pools](/pools), under Finished', 'No, ended May 31, 2021'],
            ['Staked PLANT in the **Garden**', '[Gardens](/gardens)', 'Yes'],
            ['Staked CAKE in the **CAKE Garden**', '[Gardens](/gardens)', 'No, rewards are off'],
            [
              'Staked **PLANT-BUSD, PLANT-USDC or PLANT-CAKE** LP',
              '[Farms](/farms), under Finished',
              'No, rewards are off',
            ],
            ['Staked **V1** LP tokens in early 2021', '[Farms](/farms), under Finished', 'No, rewards are off'],
            ['Staked in a **Vertical Garden**', '[Vertical Gardens](/verticalgardens)', 'Only the CAKE one'],
          ],
        ),
      },
      {
        id: 'check-on-chain',
        heading: 'Check a stake without the app',
        body: `The farm and garden contract answers this question directly, and reading it is free:

1. Open the [MasterGardener contract](${MASTER_GARDENER_URL}#readContract) on BscScan, in **Read Contract**.
2. Find **userInfo**. Enter a pool ID from the table below and your wallet address.
3. **amount** is your stake. Divide it by 10^18. Zero means nothing is staked there.

${POOL_IDS_TABLE}`,
      },
      {
        id: 'other-contracts',
        heading: 'Pools and vertical gardens',
        body: `Pools and Vertical Gardens are separate contracts, so they do not appear in MasterGardener under your address.

${table(
  ['Finished pool', 'Contract'],
  pools.map(({ stakingToken, contractAddress }) => [`${stakingToken.symbol} pool`, addressLink(contractAddress[56])]),
)}

${VERTICAL_GARDENS_TABLE}

A Vertical Garden checks that it still has your approval for the token you staked, and for PLANT when it pays rewards, even when you withdraw. If you [revoked the approval](/documentation/revoke-token-approvals), press **Enable** again before you unstake.`,
      },
      {
        id: 'v1',
        heading: 'LP tokens from PancakeSwap V1',
        body: `The first PLANT-BNB and PLANT-BUSD farms used PancakeSwap V1 pairs. Unstake them here, but do not look for them on PlantSwap’s Liquidity page, which reads V2 pairs only. The liquidity comes out through the PancakeSwap V1 router, ${addressLink('0x05fF2B0DB69458A0750badebc4f9e13aDd608C7F')}.`,
      },
      {
        id: 'emergency',
        heading: 'If unstaking fails',
        body: 'Check that the wallet has BNB, then try again. MasterGardener also has an **emergencyWithdraw** function that returns the whole stake of one pool and gives up its pending rewards. Use it only when the normal way fails. If you are stuck, [write to us](/contact-us) with the transaction hash. Do not send your seed phrase.',
      },
    ],
    faq: [
      {
        question: 'Did I lose the tokens I staked in 2021?',
        answer:
          'Not because the pool ended. An ended pool stops paying rewards, and the stake stays withdrawable by the wallet that made it. Its value has changed with the token’s price.',
      },
      {
        question: 'Why does the app show no stake?',
        answer:
          'Most often it is another wallet address, another network, or the Live tab when the stake is under Finished. Read userInfo on BscScan to be sure.',
      },
      {
        question: 'Do I still earn PLANT in a finished farm?',
        answer: 'No new rewards. PLANT that was earned before the rewards were turned off is paid when you unstake.',
      },
    ],
    related: ['/pools', '/documentation/how-to-add-liquidity', '/documentation/contracts'],
  },
]
