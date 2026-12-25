import donations from '../constants/donations'
import {
  FARMS_TABLE,
  GARDENS_TABLE,
  PID,
  PLANT_ADDRESS,
  PROPOSALS_TABLE,
  SNAPSHOT_DATE,
  VERTICAL_GARDENS_TABLE,
  bscScan,
  formatNumber,
  rewardShare,
  snapshot,
} from './facts'
import contracts from '../constants/contracts'
import { FUND_SPLIT_ANSWER } from '../constants/fundContent'
import { DEVELOPMENT_FUND_WALLET } from '../constants/fundWallets'
import type { PageContent } from './types'

/** Text shown under an app page, so the page explains itself to people and to crawlers that run no JavaScript. */
export interface AppGuide extends PageContent {
  /** Heading of the block under the app page */
  heading: string
}

const donated = formatNumber(donations.reduce((total, { amountUsd }) => total + amountUsd, 0))

export const APP_GUIDES: AppGuide[] = [
  {
    path: '/',
    heading: 'What you can do on PlantSwap',
    intro:
      'PlantSwap is a decentralized finance (DeFi) app on BNB Smart Chain. You can swap BEP-20 tokens, stake the PLANT token, farm with LP tokens and vote on proposals. Part of the fees and of new PLANT goes to a Development Fund that is split between tree planting, PLANT burns and operating costs.',
    sections: [
      {
        id: 'start',
        heading: 'Start here',
        body: '- [Set up a wallet for BNB Smart Chain](/documentation/add-bnb-smart-chain-to-metamask)\n- [Swap tokens](/documentation/how-to-swap-tokens) through PancakeSwap V2 liquidity\n- [Stake PLANT](/documentation/how-to-stake-plant) in the Garden\n- [Farm PLANT with PLANT-BNB LP tokens](/documentation/how-to-farm-plant)\n- [Compare gardens, farms and vertical gardens](/documentation/gardens-vs-farms)',
      },
      {
        id: 'verify',
        heading: 'Check it yourself',
        body: `- [PLANT token](/plant-token): address, supply, emission and burns
- [Smart contract addresses](/documentation/contracts) with BscScan links
- [Development Fund](/developmentfund): the 45/45/10 split, its wallets and $${donated} of donations made in 2021
- [Governance results](/vote#results) from Snapshot
- [Risks and safety checks](/documentation/defi-risks)`,
      },
      {
        id: 'tools',
        heading: 'Free calculators',
        body: '- [Impermanent loss calculator](/tools/impermanent-loss-calculator)\n- [APR to APY calculator](/tools/apr-to-apy-calculator)',
      },
    ],
    related: [],
  },
  {
    path: '/swap',
    heading: 'About swapping on PlantSwap',
    intro:
      'Swap BEP-20 tokens on BNB Smart Chain from your own wallet. Trades go to the PancakeSwap V2 router and use its liquidity. Each pair on the route charges 0.25%, and PlantSwap adds no fee of its own.',
    sections: [
      {
        id: 'before-you-confirm',
        heading: 'Check before you confirm',
        body: `- **Token address:** names can be copied. PLANT is [${PLANT_ADDRESS}](${bscScan(PLANT_ADDRESS, 'token')}).
- **Minimum received:** the least you get before the trade reverts. The default slippage tolerance is 0.5%.
- **Price impact:** the app asks again from 10% and blocks the swap over 15%, outside expert mode.
- **BNB for gas:** keep some in the wallet.

New here? Follow [how to swap tokens](/documentation/how-to-swap-tokens). If a trade was rejected, see [why swaps fail](/documentation/swap-failed).`,
      },
    ],
    related: ['/documentation/how-to-swap-tokens', '/documentation/swap-failed', '/plant-token'],
  },
  {
    path: '/farms',
    heading: 'About PlantSwap farms',
    intro: `A farm pays PLANT for staking LP tokens. On ${SNAPSHOT_DATE} the PLANT-BNB farm was the only one with rewards turned on, and it received ${rewardShare(PID.plantBnbFarm)} of the PLANT created per block. There is no deposit fee, lock or withdrawal fee.`,
    sections: [
      {
        id: 'farm-list',
        heading: 'Farms and reward shares',
        body: `${FARMS_TABLE}

Read from the [MasterGardener contract](${bscScan(contracts.masterGardener[56])}) on ${SNAPSHOT_DATE}. The cards on this page show live values.`,
      },
      {
        id: 'how-farms-work',
        heading: 'How it works',
        body: '1. [Add liquidity](/documentation/how-to-add-liquidity) to the PLANT-BNB pair to get LP tokens.\n2. Stake them in the farm.\n3. Harvest PLANT when you want.\n\nYour LP tokens keep earning swap fees while staked. The main risk is [impermanent loss](/tools/impermanent-loss-calculator). The full steps are in [how to farm PLANT](/documentation/how-to-farm-plant).',
      },
    ],
    related: ['/documentation/how-to-farm-plant', '/documentation/gardens-vs-farms', '/documentation/defi-risks'],
  },
  {
    path: '/gardens',
    heading: 'About PlantSwap gardens',
    intro: `A garden pays PLANT for staking one token. The PLANT Garden has no deposit fee and received ${rewardShare(PID.plantGarden)} of the PLANT created per block on ${SNAPSHOT_DATE}. There is no lock, and unstaking also pays out your pending rewards.`,
    sections: [
      {
        id: 'garden-list',
        heading: 'Gardens and deposit fees',
        body: `${GARDENS_TABLE}

Read from the [MasterGardener contract](${bscScan(contracts.masterGardener[56])}) on ${SNAPSHOT_DATE}. The 1% deposit fee was [approved by vote in July 2021](/vote#results) and goes to the [Development Fund](/developmentfund).`,
      },
      {
        id: 'compounding',
        heading: 'Compounding',
        body: 'Rewards are not staked for you. Harvest and stake again to compound, and use the [APR to APY calculator](/tools/apr-to-apy-calculator) to see whether it is worth the gas.',
      },
    ],
    related: ['/documentation/how-to-stake-plant', '/documentation/gardens-vs-farms', '/plant-token'],
  },
  {
    path: '/pools',
    heading: 'About the finished pools',
    intro:
      'The PlantSwap Pools ended on May 31, 2021 and pay no rewards. This page remains so that you can withdraw tokens you left in the PLANT, BUSD or CAKE pool. To stake PLANT today, use the [PLANT Garden](/gardens).',
    sections: [
      {
        id: 'withdraw',
        heading: 'Withdraw from a finished pool',
        body: '1. Connect the wallet you used in 2021.\n2. Open the **Finished** tab.\n3. Unstake your tokens and confirm in the wallet.\n\nThe pool addresses are on the [contracts page](/documentation/contracts#finished-pools).',
      },
    ],
    related: ['/documentation/how-to-stake-plant', '/documentation/gardens-vs-farms'],
  },
  {
    path: '/verticalgardens',
    heading: 'About vertical gardens',
    intro:
      'A vertical garden stakes your token on another platform and, at the same time, earns PLANT from MasterGardener. The CAKE Vertical Garden is the one still open. It is a beta contract with a 1% deposit fee and a 15% cut of rewards.',
    sections: [
      {
        id: 'vertical-garden-list',
        heading: 'Vertical gardens, fees and contracts',
        body: `${VERTICAL_GARDENS_TABLE}

Half of the reward cut goes to the [Development Fund](/developmentfund). The other half is used to buy and burn PLANT.`,
      },
      {
        id: 'vertical-garden-checks',
        heading: 'Check before you deposit',
        body: `- The CAKE garden’s share of PLANT rewards was cut by a [vote that closed on December 18, 2026](/vote#results). It received ${rewardShare(PID.cakeVerticalGarden)} on ${SNAPSHOT_DATE}.
- It stakes in PancakeSwap’s first MasterChef contract. Check on the card whether that contract still pays CAKE.
- Compare the result with [the other ways to earn PLANT](/documentation/gardens-vs-farms), which have no reward cut.`,
      },
    ],
    related: ['/documentation/gardens-vs-farms', '/documentation/defi-risks'],
  },
  {
    path: '/collectiblesfarms',
    heading: 'About the Collectibles Farm',
    intro:
      'The Collectibles Farm pays PLANT for staking PlantSwap Gardeners, the project’s NFTs on BNB Smart Chain. The farm that is open accepts every Gardener. It is a beta feature.',
    sections: [
      {
        id: 'collectibles-farm-steps',
        heading: 'Stake a Gardener',
        body: `1. Hold a Gardener NFT from the [PlantSwap Gardeners collection](${bscScan(contracts.plantswapGardeners[56])}).
2. Enable the farm for the collection.
3. Choose the NFT, stake it and confirm.
4. Harvest PLANT, or unstake to get the NFT back.

The farm had ${rewardShare(PID.collectiblesFarm)} of the PLANT reward points on ${SNAPSHOT_DATE}. Part of the rewards goes to PLANT burns and the [Development Fund](/developmentfund).`,
      },
    ],
    related: ['/documentation/gardens-vs-farms', '/documentation/contracts'],
  },
  {
    path: '/collectibles',
    heading: 'About PlantSwap collectibles',
    intro:
      'PlantSwap collectibles are NFTs on BNB Smart Chain called Gardeners. You can use one as a profile picture and stake it in the Collectibles Farm to earn PLANT.',
    sections: [
      {
        id: 'gardeners',
        heading: 'The Gardeners collection',
        body: `- **First Gardeners:** Casual Farmer, Casual Gardener, Pickup, Tractor and Scarecrow. Public minting for these five has ended.
- **PlantSwap Gardeners:** the PlantSwap Barn, Pickup and Farmer.
- **Relax Gardeners:** one for the PLANT Garden and one for each PLANT farm.
- **Active flowers:** nine flowers, from Lily to Daffodil, that reward activity points.

The collection’s contract is [${contracts.plantswapGardeners[56]}](${bscScan(contracts.plantswapGardeners[56])}), with the symbol PSG.`,
      },
    ],
    related: ['/documentation/contracts', '/documentation/gardens-vs-farms'],
  },
  {
    path: '/foundation',
    heading: 'About the PlantSwap Foundation',
    intro: `The PlantSwap Foundation is the part of the project that funds environmental work. It is paid for by the Development Fund, which assigns 45% to tree planting. In May, June and July 2021 the fund sent $${donated} to the Rainforest Foundation in four on-chain transactions.`,
    sections: [
      {
        id: 'foundation-funding',
        heading: 'Where the money comes from',
        body: '- Deposit fees from [gardens](/gardens) and [vertical gardens](/verticalgardens)\n- A share of the PLANT created for farming rewards\n- The [fixed price sale](/foundation/buy) of PLANT collected by the Foundation\n- [Direct donations](/foundation/donate) of BNB or tokens\n\nThe split, the wallets and every donation transaction are on the [Development Fund page](/developmentfund).',
      },
      {
        id: 'foundation-voice',
        heading: 'How to take part',
        body: 'Suggest an ecological non-profit from this page, or vote on [governance proposals](/vote) with the PLANT in your wallet. For a partnership, [contact the team](/contact-us).',
      },
    ],
    related: ['/developmentfund', '/foundation/donate', '/foundation/buy', '/tree'],
  },
  {
    path: '/foundation/buy',
    heading: 'About the fixed price sale',
    intro:
      'The PlantSwap Foundation sells PLANT it has collected from rewards at a fixed price in BUSD, USDT or USDC. The price does not move with the size of your order, because the sale does not trade against a liquidity pool.',
    sections: [
      {
        id: 'sale-payment',
        heading: 'Where your payment goes',
        body: 'The sale contract splits each payment: 45% to the Foundation’s [Development Fund](/developmentfund) wallet, 45% to buying back and burning PLANT, and 10% to operating expenses.',
      },
      {
        id: 'sale-steps',
        heading: 'How to buy',
        body: '1. Connect a wallet on [BNB Smart Chain](/documentation/add-bnb-smart-chain-to-metamask).\n2. Compare the fixed price with the market price shown above it. The fixed price can be higher or lower.\n3. Choose the stablecoin and the amount of PLANT.\n4. Approve the stablecoin, then buy.\n\nThe owner sets the price and can close the sale. The stock is limited to the PLANT held by the contract.',
      },
      {
        id: 'sale-origin',
        heading: 'Why the sale exists',
        body: `PLANT holders approved it in a [vote that closed on December 14, 2026](/vote#results). The sale contract is [${contracts.plantswapFixedPriceSale[56]}](${bscScan(contracts.plantswapFixedPriceSale[56])}).`,
      },
    ],
    faq: [
      {
        question: 'Is the fixed price always better than the market?',
        answer: 'No. The market price can fall below it. The form shows both prices, so compare them before you buy.',
      },
    ],
    related: ['/plant-token', '/documentation/how-to-swap-tokens', '/developmentfund'],
  },
  {
    path: '/foundation/donate',
    heading: 'About donating to the Development Fund',
    intro:
      'This page sends BNB or a BEP-20 token from your wallet straight to the PlantSwap Development Fund wallet on BNB Smart Chain. It is a plain transfer: nothing is swapped, and you receive nothing in return.',
    sections: [
      {
        id: 'donation-recipient',
        heading: 'Who receives your donation',
        body: `The recipient is the Development Fund wallet, [${DEVELOPMENT_FUND_WALLET}](${bscScan(DEVELOPMENT_FUND_WALLET)}), not a non-profit. ${FUND_SPLIT_ANSWER} BNB is the exception: it stays in the wallet to pay the gas of its transfers.`,
      },
      {
        id: 'donation-steps',
        heading: 'How to donate',
        body: '1. Connect a wallet on [BNB Smart Chain](/documentation/add-bnb-smart-chain-to-metamask).\n2. Choose BNB or a token, and the amount.\n3. Check the amount and the recipient address, then confirm in your wallet.\n\nYou need a little BNB to pay the gas.',
      },
    ],
    faq: [
      {
        question: 'Can I get a donation back?',
        answer:
          'No. A transfer on BNB Smart Chain is final. Check the token, the amount and the address before you confirm.',
      },
    ],
    related: ['/developmentfund', '/foundation', '/foundation/buy'],
  },
  {
    path: '/vote',
    heading: 'How PlantSwap voting works',
    intro:
      'PlantSwap governance runs on Snapshot, in the plantswap.eth space. One PLANT in your wallet is one vote. Voting is a signed message, so it costs no gas.',
    steps: {
      heading: 'Cast a vote',
      items: [
        {
          name: 'Hold PLANT in your wallet',
          text: 'Voting power is your wallet balance at the block when the proposal was created. PLANT that is staked or in an LP token at that block is not counted.',
        },
        { name: 'Open the proposal', text: 'Choose an open proposal on this page. It opens on Snapshot.' },
        { name: 'Vote and sign', text: 'Connect the same wallet, pick an option and sign the message.' },
      ],
    },
    sections: [
      {
        id: 'create-proposal',
        heading: 'Create a proposal',
        body: 'You need at least 1 PLANT in your wallet to publish a proposal in the [Snapshot space](https://snapshot.box/#/s:plantswap.eth). Say what should change, why, and which options people can choose.',
      },
      {
        id: 'results',
        heading: 'Results of past votes',
        body: `${PROPOSALS_TABLE}

${snapshot.proposals.length} closed proposals as of ${SNAPSHOT_DATE}. “Votes” is the number of wallets that voted. Snapshot results are not executed automatically: the team applies them to the contracts.`,
      },
    ],
    related: ['/plant-token', '/documentation/how-to-stake-plant', '/developmentfund'],
  },
  {
    path: '/teams',
    heading: 'About PlantSwap teams',
    intro:
      'PlantSwap has three teams, each named after an environmental cause. You join one when you create a profile, and the leaderboard ranks teams by the points of their members.',
    sections: [
      {
        id: 'team-list',
        heading: 'The three teams',
        body: '- **Rainforest:** rainforest protection\n- **NewTrees:** planting new trees\n- **Wildlife:** nature and wildlife conservation\n\nTo join, connect a wallet and create a profile. A profile needs PLANT and a [Gardener NFT](/collectibles).',
      },
    ],
    related: ['/collectibles', '/foundation'],
  },
  {
    path: '/tree',
    heading: 'What the Tree token is meant to do',
    intro:
      'The Tree token is a goal of the PlantSwap project, not a token you can buy today. The idea is to let the community govern how the Development Fund is spent. Be careful with anyone who offers you a PlantSwap Tree token.',
    sections: [
      {
        id: 'tree-goals',
        heading: 'Planned uses',
        body: '- Vote on how donations are divided between organizations\n- Suggest new non-profits\n- Vote on farms, pools and the token economy\n- Vote on development priorities\n\nThe long-term aim is a decentralized autonomous foundation. Until then, PLANT holders vote on [Snapshot](/vote).',
      },
      {
        id: 'tree-caution',
        heading: 'A word of caution',
        body: 'PlantSwap is an experiment in active development. Read the [risks](/documentation/defi-risks) and use it at your own risk. To help build it, [contact the team](/contact-us).',
      },
    ],
    related: ['/foundation', '/vote', '/roadmap'],
  },
  {
    path: '/contact-us',
    heading: 'Before you write to us',
    intro:
      'Use the form for support, partnerships, press or security reports. The team usually answers within 2 to 3 business days. PlantSwap never asks for your seed phrase or private key.',
    sections: [
      {
        id: 'quick-answers',
        heading: 'Quick answers',
        body: '- [My swap failed](/documentation/swap-failed)\n- [My wallet is on the wrong network](/documentation/add-bnb-smart-chain-to-metamask#wrong-network)\n- [What is the PLANT address?](/plant-token)\n- [Is this contract yours?](/documentation/contracts)',
      },
      {
        id: 'what-to-include',
        heading: 'What to include',
        body: 'For a transaction problem, send the transaction hash, the wallet you use and what you expected. For a security issue, put “Security” in the subject.',
      },
    ],
    related: ['/documentation', '/documentation/defi-risks'],
  },
]

export const getAppGuide = (path: string): AppGuide | undefined => APP_GUIDES.find((guide) => guide.path === path)
