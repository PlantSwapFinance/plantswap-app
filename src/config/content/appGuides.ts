import {
  DONATED,
  FARMS_TABLE,
  FUND_MINT_RATE,
  GARDENS_TABLE,
  PID,
  PLANT_ADDRESS,
  PLANT_PER_DAY,
  PROPOSALS_TABLE,
  SNAPSHOT_DATE,
  SUPPLY,
  VERTICAL_GARDENS_TABLE,
  bscScan,
  formatNumber,
  rewardShare,
  snapshot,
  table,
} from './facts'
import { FUND_FLOW_ALT, FUND_SOURCES, FUND_USES } from './fundFlow'
import contracts from '../constants/contracts'
import { FUND_SPLIT_ANSWER } from '../constants/fundContent'
import { DEVELOPMENT_FUND_WALLET, TREE_PLANTING_WALLET } from '../constants/fundWallets'
import type { PageContent } from './types'

/** Text shown under an app page, so the page explains itself to people and to crawlers that run no JavaScript. */
export interface AppGuide extends PageContent {
  /** Heading of the block under the app page */
  heading: string
}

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
        body: '- [Set up a wallet for BNB Smart Chain](https://docs.plantswap.finance/guides/add-bnb-smart-chain-to-metamask)\n- [Buy PLANT](https://docs.plantswap.finance/guides/how-to-buy-plant)\n- [Swap tokens](https://docs.plantswap.finance/guides/how-to-swap-tokens) through PancakeSwap V2 liquidity\n- [Stake PLANT](https://docs.plantswap.finance/guides/how-to-stake-plant) in the Garden\n- [Farm PLANT with PLANT-BNB LP tokens](https://docs.plantswap.finance/guides/how-to-farm-plant)\n- [Compare gardens, farms and vertical gardens](https://docs.plantswap.finance/guides/gardens-vs-farms)\n- [Withdraw a stake from 2021](https://docs.plantswap.finance/guides/withdraw-old-deposits)',
      },
      {
        id: 'verify',
        heading: 'Check it yourself',
        body: `- [PLANT token](/plant-token): address, supply, emission and burns
- [Smart contract addresses](/documentation/contracts) with BscScan links
- [Development Fund](/developmentfund): the 45/45/10 split, its wallets and $${DONATED} of donations made in 2021
- [Governance results](/vote#results) from Snapshot
- [Risks and safety checks](https://docs.plantswap.finance/guides/defi-risks)`,
      },
      {
        id: 'tools',
        heading: 'Free calculators',
        body: '- [Price impact and slippage calculator](/tools/price-impact-calculator)\n- [Yield farming calculator](/tools/yield-farming-calculator)\n- [Impermanent loss calculator](/tools/impermanent-loss-calculator)\n- [APR to APY calculator](/tools/apr-to-apy-calculator)',
      },
    ],
    related: [],
  },
  {
    path: '/project',
    heading: 'PlantSwap in detail',
    intro: `PlantSwap (plantswap.finance) is a decentralized finance app on BNB Smart Chain, live since April 2021. It has its own token, PLANT, and sets aside 45% of its Development Fund for planting trees. This part covers how it works, what it has done so far and what else shares its name.`,
    sections: [
      {
        id: 'facts',
        heading: 'Key facts',
        body: `${table(
          ['', 'PlantSwap'],
          [
            ['Website', 'plantswap.finance'],
            ['Type', 'DeFi app: swaps, staking, yield farming, NFTs and governance'],
            ['Network', 'BNB Smart Chain, chain ID 56'],
            ['Launched', 'April 2021'],
            ['Token', `[PLANT](/plant-token), ${PLANT_ADDRESS}`],
            ['Liquidity for swaps', 'PancakeSwap V2'],
            ['Governance', 'Snapshot, plantswap.eth'],
            ['Donated to non-profits', `$${DONATED}, all in 2021`],
            ['Source code', '[github.com/PlantSwapFinance](https://github.com/PlantSwapFinance)'],
            ['Audit', 'No report is linked on this site'],
          ],
        )}`,
      },
      {
        id: 'how-it-works',
        heading: 'How the pieces fit together',
        body: `1. **Swaps** go to PancakeSwap V2. PlantSwap adds no fee, so it earns nothing from them.
2. **Farms and gardens** pay PLANT to people who stake. The rewards are newly created PLANT.
3. **The Development Fund** receives extra PLANT worth 10% of those rewards, the 1% deposit fee of some gardens and part of the rewards of vertical gardens.
4. **The fund is split** 45% for trees, 45% for burning PLANT and 10% for costs. [See the wallets and records](/developmentfund).
5. **PLANT holders vote** on changes such as which farm gets the rewards. [See every result](/vote#results).`,
      },
      {
        id: 'timeline',
        heading: 'Timeline',
        body: table(
          ['When', 'What happened'],
          [
            ['April 2021', 'PLANT presale on Bounce, first liquidity, farms and the PLANT Garden'],
            ['May 2021', 'First donations to the Rainforest Foundation; the original Pools ended on May 31'],
            [
              'June and July 2021',
              'Two more donations; PLANT holders approved a 1% deposit fee on gardens other than PLANT',
            ],
            ['August 2021', 'Vote to burn part of the PLANT emission'],
            [
              'December 2026',
              'Votes to focus rewards on PLANT-BNB and the PLANT Garden, and to open the fixed price sale',
            ],
          ],
        ),
      },
      {
        id: 'name',
        heading: 'Other things called PlantSwap',
        body: `The name is shared by several projects that are not this one:

- **Apps and websites for trading houseplants,** cuttings and seeds. This PlantSwap does not trade plants.
- **NFT collections and tokens on other networks** named PlantSwap or PLANT. This project’s PLANT exists only on BNB Smart Chain, at ${PLANT_ADDRESS}.

To be sure you have the right one, check that the address bar says **plantswap.finance**. The official channels are [X](https://x.com/plantswapdefi), [Telegram](https://t.me/plantswapfinance), [Medium](https://plantswapfinance.medium.com) and [GitHub](https://github.com/PlantSwapFinance).`,
      },
      {
        id: 'who-for',
        heading: 'Who it is for, and who it is not for',
        body: 'PlantSwap suits people who already use a wallet on BNB Smart Chain, want exposure to PLANT and accept the risk of a small, experimental project. It is not a savings product: rewards are paid in PLANT, which has no maximum supply and a small market. Read the [risks](https://docs.plantswap.finance/guides/defi-risks) first.',
      },
    ],
    related: [
      'https://docs.plantswap.finance/guides/plantswap-vs-pancakeswap',
      '/plant-token',
      '/developmentfund',
      '/roadmap',
    ],
  },
  {
    path: '/developmentfund',
    heading: 'About the Development Fund',
    intro: `The Development Fund is the wallet that collects PlantSwap’s income. By ${SNAPSHOT_DATE}, $${DONATED} had been donated from it, in four transactions between May and July 2021, and the burn address held ${SUPPLY.burned} PLANT. No later donation is recorded.`,
    sections: [
      {
        id: 'fund-flow',
        heading: 'How money moves through the fund',
        image: {
          src: '/images/charts/development-fund-flow.svg',
          alt: FUND_FLOW_ALT,
          caption: 'Where the Development Fund’s income comes from and how it is split',
          width: 800,
          height: 440,
        },
        body: table(
          ['Source', 'What the fund gets'],
          FUND_SOURCES.map(({ row }) => row),
        ),
      },
      {
        id: 'fund-master-gardener',
        heading: 'How much PLANT the MasterGardener sends to the fund',
        body: `For every 10 PLANT of rewards, the [MasterGardener](${bscScan(contracts.masterGardener[56])}) creates 1 more PLANT for the fund. The fund therefore gets 1 of every 11 new PLANT, about ${formatNumber((FUND_MINT_RATE / (1 + FUND_MINT_RATE)) * 100, 1)}%.

${table(
  ['New PLANT', 'Rewards of farms and gardens', 'Development Fund'],
  [
    [
      'Per block',
      `${snapshot.plantPerBlock} PLANT`,
      `${formatNumber(snapshot.plantPerBlock * FUND_MINT_RATE, 4)} PLANT`,
    ],
    ['Per day, about', `${formatNumber(PLANT_PER_DAY)} PLANT`, `${formatNumber(PLANT_PER_DAY * FUND_MINT_RATE)} PLANT`],
    [
      'Per 30 days, about',
      `${formatNumber(PLANT_PER_DAY * 30)} PLANT`,
      `${formatNumber(PLANT_PER_DAY * 30 * FUND_MINT_RATE)} PLANT`,
    ],
  ],
)}

- **It is not taken from your harvest.** Farms and gardens pay you the full reward the app shows.
- **It arrives in steps.** The PLANT is created when someone deposits, withdraws or harvests in a pool, for all the blocks since that pool’s last update.
- **The 10% is fixed in the contract.** The amount changes only with the rewards per block, which the owner of the MasterGardener can set.

These amounts use the settings of ${SNAPSHOT_DATE} and count only the PLANT created by the MasterGardener, not the other sources above.`,
      },
      {
        id: 'fund-uses',
        heading: 'What happens after the split',
        body: `${table(
          ['Share', 'What happens to it'],
          FUND_USES.map(({ row }) => row),
        )}

The team splits each token on its own, in three transfers sent from the fund’s wallet. Before a split, it can:

- **Swap another token for PLANT** at the market price. The PLANT comes back to the fund to be split.
- **Send PLANT to the [fixed price sale](/foundation/buy)**, which sells it for stablecoins.

BNB is not split. It stays in the wallet to pay for gas.`,
      },
      {
        id: 'fund-balances',
        heading: 'What the wallets held',
        body: `${table(
          ['Wallet', `Balance on ${SNAPSHOT_DATE}`],
          [
            [
              `[Development Fund](${bscScan(DEVELOPMENT_FUND_WALLET)}), not split yet`,
              `${formatNumber(snapshot.fund.plant)} PLANT`,
            ],
            [
              `[Tree planting](${bscScan(TREE_PLANTING_WALLET)}), waiting to be donated`,
              `${snapshot.fund.treeWalletBnb} BNB and ${snapshot.fund.treeWalletUsdc} USDC`,
            ],
            [`[Burn address](${bscScan(SUPPLY.burnAddress)}), out of circulation`, `${SUPPLY.burned} PLANT`],
          ],
        )}

Only the main balances are listed. The [wallets page](/developmentfund/split) shows live figures.`,
      },
      {
        id: 'fund-verify',
        heading: 'Check it yourself',
        body: '1. Open a wallet above on BscScan and read its **Token Transfers**.\n2. For burns, look at PLANT sent to the burn address, or use the burn log on this page.\n3. For donations, open the transaction links in the donations table. They were made on Ethereum, so they open on Etherscan.\n\nThe split is carried out by the team from these wallets. It is a public commitment, not something the contracts enforce for every source.',
      },
    ],
    faq: [
      {
        question: 'How many trees has PlantSwap planted?',
        answer: `PlantSwap has not published a number of trees. What can be checked is the money: $${DONATED} sent to the Rainforest Foundation in 2021, which protects rainforests and the rights of the people who live there.`,
      },
      {
        question: 'Who controls the Development Fund?',
        answer:
          'The PlantSwap team holds the wallets. PLANT holders can vote on proposals on Snapshot, and the team applies the results by hand.',
      },
    ],
    related: ['/foundation', '/plant-token', '/vote', '/documentation/contracts'],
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

New here? Follow [how to swap tokens](https://docs.plantswap.finance/guides/how-to-swap-tokens). If a trade was rejected, see [why swaps fail](https://docs.plantswap.finance/guides/swap-failed).`,
      },
    ],
    related: [
      'https://docs.plantswap.finance/guides/how-to-swap-tokens',
      '/tools/price-impact-calculator',
      'https://docs.plantswap.finance/guides/swap-failed',
      'https://docs.plantswap.finance/guides/check-a-token',
    ],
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
        body: '1. [Add liquidity](https://docs.plantswap.finance/guides/how-to-add-liquidity) to the PLANT-BNB pair to get LP tokens.\n2. Stake them in the farm.\n3. Harvest PLANT when you want.\n\nYour LP tokens keep earning swap fees while staked. The main risk is [impermanent loss](/tools/impermanent-loss-calculator). The full steps are in [how to farm PLANT](https://docs.plantswap.finance/guides/how-to-farm-plant).',
      },
    ],
    related: [
      'https://docs.plantswap.finance/guides/how-to-farm-plant',
      'https://docs.plantswap.finance/guides/gardens-vs-farms',
      'https://docs.plantswap.finance/guides/defi-risks',
    ],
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
    related: [
      'https://docs.plantswap.finance/guides/how-to-stake-plant',
      'https://docs.plantswap.finance/guides/gardens-vs-farms',
      '/plant-token',
    ],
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
        body: '1. Connect the wallet you used in 2021.\n2. Open the **Finished** tab.\n3. Unstake your tokens and confirm in the wallet.\n\nFor farms, gardens and vertical gardens, or to check a stake on BscScan, see [how to withdraw old deposits](https://docs.plantswap.finance/guides/withdraw-old-deposits).',
      },
    ],
    related: [
      'https://docs.plantswap.finance/guides/withdraw-old-deposits',
      'https://docs.plantswap.finance/guides/how-to-stake-plant',
    ],
  },
  {
    path: '/verticalgardens',
    heading: 'About vertical gardens',
    intro:
      'A vertical garden stakes your token on another platform and, at the same time, earns PLANT from MasterGardener. All of them are finished and take no new deposits. You can still withdraw your stake.',
    sections: [
      {
        id: 'vertical-garden-list',
        heading: 'Vertical gardens, fees and contracts',
        body: `${VERTICAL_GARDENS_TABLE}

Half of the reward cut goes to the [Development Fund](/developmentfund). The other half is used to buy and burn PLANT.`,
      },
      {
        id: 'vertical-garden-withdraw',
        heading: 'Withdraw your stake',
        body: `- The CAKE, ODDZ, CHESS and EGGP gardens reject normal withdrawals. PancakeSwap no longer pays rewards to the first three, and Eggplant takes a fee that the EGGP garden cannot cover. The app uses their emergency withdrawal instead: you get your stake back and give up the pending rewards.
- After a reward update of the EGGP garden, its withdrawals fail for three days. The app no longer offers that update. If your withdrawal fails, try again three days later.
- The BANANA garden has one last reward to collect. After that, its normal withdrawals fail for everyone, so the app uses the emergency withdrawal there too, and you give up the pending rewards.
- The ODDZ and CHESS gardens keep only part of the stakes where withdrawals are paid from. The app shows how much you can withdraw now.
- The CAKE garden still received ${rewardShare(PID.cakeVerticalGarden)} of the PLANT rewards on ${SNAPSHOT_DATE}, but nobody can harvest them.
- The contract’s admin can move staked tokens. Read the [contract risks](https://docs.plantswap.finance/guides/defi-risks#contracts).`,
      },
    ],
    related: [
      'https://docs.plantswap.finance/guides/gardens-vs-farms',
      'https://docs.plantswap.finance/guides/defi-risks',
    ],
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
    related: ['https://docs.plantswap.finance/guides/gardens-vs-farms', '/documentation/contracts'],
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
    related: ['/documentation/contracts', 'https://docs.plantswap.finance/guides/gardens-vs-farms'],
  },
  {
    path: '/foundation',
    heading: 'About the PlantSwap Foundation',
    intro: `The PlantSwap Foundation is the part of the project that funds environmental work. It is paid for by the Development Fund, which assigns 45% to tree planting. In May, June and July 2021 the fund sent $${DONATED} to the Rainforest Foundation in four on-chain transactions.`,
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
        body: '1. Connect a wallet on [BNB Smart Chain](https://docs.plantswap.finance/guides/add-bnb-smart-chain-to-metamask).\n2. Choose the stablecoin and the amount of PLANT.\n3. Compare what you pay with what the market would cost for the same amount. The fixed price can be higher or lower.\n4. Approve the stablecoin, then buy.\n\nThe owner sets the price and can close the sale. The stock is limited to the PLANT held by the contract.',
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
        answer:
          'No. The market price can fall below it. For the amount you type, the form shows what the market would cost and which of the two is cheaper, before gas.',
      },
    ],
    related: ['https://docs.plantswap.finance/guides/how-to-buy-plant', '/plant-token', '/developmentfund'],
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
        body: '1. Connect a wallet on [BNB Smart Chain](https://docs.plantswap.finance/guides/add-bnb-smart-chain-to-metamask).\n2. Choose BNB or a token, and the amount.\n3. Check the amount and the recipient address, then confirm in your wallet.\n\nYou need a little BNB to pay the gas.',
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
    related: ['/plant-token', 'https://docs.plantswap.finance/guides/how-to-stake-plant', '/developmentfund'],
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
        body: 'PlantSwap is an experiment in active development. Read the [risks](https://docs.plantswap.finance/guides/defi-risks) and use it at your own risk. To help build it, [contact the team](/contact-us).',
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
        body: '- [My swap failed](https://docs.plantswap.finance/guides/swap-failed)\n- [My wallet is on the wrong network](https://docs.plantswap.finance/guides/add-bnb-smart-chain-to-metamask#wrong-network)\n- [I staked in 2021 and want my tokens back](https://docs.plantswap.finance/guides/withdraw-old-deposits)\n- [What is the PLANT address?](/plant-token)\n- [Is this contract yours?](/documentation/contracts)',
      },
      {
        id: 'what-to-include',
        heading: 'What to include',
        body: 'For a transaction problem, send the transaction hash, the wallet you use and what you expected. For a security issue, put “Security” in the subject.',
      },
    ],
    related: ['/documentation', 'https://docs.plantswap.finance/guides/defi-risks'],
  },
]

export const getAppGuide = (path: string): AppGuide | undefined => APP_GUIDES.find((guide) => guide.path === path)
