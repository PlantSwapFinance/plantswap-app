import {
  ALLOCATIONS_TABLE,
  FARMS_TABLE,
  GARDENS_TABLE,
  PID,
  PLANT_ADDRESS,
  SNAPSHOT_DATE,
  VERTICAL_GARDENS_TABLE,
  bscScan,
  rewardShare,
  snapshot,
  table,
} from './facts'
import contracts from '../constants/contracts'
import { NETWORK_SETTINGS } from '../constants/documentation'
import type { PageContent } from './types'

const MASTER_GARDENER_URL = bscScan(contracts.masterGardener[56])
const CONTRACTS_REPO = 'https://github.com/PlantSwapFinance/plantswapfinance-contracts'

export const GUIDES: PageContent[] = [
  {
    path: '/documentation/add-bnb-smart-chain-to-metamask',
    intro:
      'The fastest way is to connect MetaMask to PlantSwap: if the wallet is on another network, the app shows a **Switch to BNB Smart Chain** button that adds the network for you. You can also add it by hand with chain ID 56 and the settings below.',
    steps: {
      heading: 'Add the network by hand',
      items: [
        {
          name: 'Open the network list',
          text: 'In MetaMask, open the network selector and choose to add a custom network.',
        },
        {
          name: 'Enter the settings',
          text: 'Copy the network name, RPC URL, chain ID, currency symbol and block explorer from the table on this page.',
        },
        {
          name: 'Save and switch',
          text: 'Save the network, then select it. The account address stays the same as on Ethereum; only the network changes.',
        },
        {
          name: 'Add BNB for fees',
          text: 'Send some BNB to the wallet **on BNB Smart Chain**. Every swap, approval and stake needs a small amount of BNB for gas.',
        },
        {
          name: 'Connect to PlantSwap',
          text: 'Open [PlantSwap](/), choose **Connect Wallet** and approve the connection.',
        },
      ],
    },
    sections: [
      {
        id: 'network-settings',
        heading: 'BNB Smart Chain network settings',
        body: `${table(['Setting', 'Value'], NETWORK_SETTINGS)}

The chain ID is what identifies the network. If a site gives you a different chain ID for BNB Smart Chain mainnet, do not use it.`,
      },
      {
        id: 'add-plant',
        heading: 'Show PLANT in your wallet',
        body: `MetaMask does not list every token by itself. Import PLANT with this contract address:

${PLANT_ADDRESS}

The symbol is PLANT and it has 18 decimals. Compare the address with the [PLANT token page](/plant-token) before you import it, because anyone can create a token with the same name.`,
      },
      {
        id: 'wrong-network',
        heading: 'Fix “unsupported network”',
        body: '- **Browser wallet:** press **Switch to BNB Smart Chain** in the yellow banner at the top of PlantSwap and approve the request in the wallet.\n- **WalletConnect:** the site cannot switch the network for you. Change to BNB Smart Chain inside the wallet app, then return to PlantSwap.\n- **Balance shows zero:** check that the wallet is on BNB Smart Chain. BNB held on another network is not visible here.\n- **The RPC does not answer:** public endpoints are sometimes busy. Pick another one from the [BNB Chain documentation](https://docs.bnbchain.org/bnb-smart-chain/developers/json_rpc/json-rpc-endpoint/).',
      },
    ],
    faq: [
      {
        question: 'What is the chain ID of BNB Smart Chain?',
        answer: 'BNB Smart Chain mainnet uses chain ID 56, which is 0x38 in hexadecimal. The testnet uses chain ID 97.',
      },
      {
        question: 'Is BNB Smart Chain the same as Binance Smart Chain (BSC)?',
        answer:
          'Yes. Binance Smart Chain was renamed BNB Smart Chain in 2022. The abbreviation BSC, the chain ID and the addresses did not change.',
      },
    ],
    related: ['/documentation/how-to-swap-tokens', '/plant-token', '/documentation/swap-failed'],
  },
  {
    path: '/documentation/how-to-swap-tokens',
    intro:
      'To swap tokens, connect a wallet on BNB Smart Chain, open [Swap](/swap), pick the two tokens, check the minimum received and price impact, then confirm in your wallet. PlantSwap sends the trade to the PancakeSwap V2 router, so it uses PancakeSwap V2 liquidity.',
    steps: {
      heading: 'Swap step by step',
      items: [
        {
          name: 'Connect your wallet',
          text: 'Use a wallet set to [BNB Smart Chain](/documentation/add-bnb-smart-chain-to-metamask) with some BNB left over for gas.',
        },
        {
          name: 'Choose the tokens',
          text: 'Select the token you pay with and the token you want. For a token that is not in the list, paste its contract address and check it on BscScan first.',
        },
        {
          name: 'Enter an amount',
          text: 'Type the amount to sell, or the amount to receive. The other side is an estimate from the current pool price.',
        },
        {
          name: 'Enable the token once',
          text: 'A token other than BNB needs an approval transaction (**Enable**) before the router can spend it. It costs gas but moves no tokens.',
        },
        {
          name: 'Review the details',
          text: 'Check the minimum received, the price impact, the liquidity provider fee and the route.',
        },
        {
          name: 'Swap and confirm',
          text: 'Press **Swap**, then confirm in the wallet. The trade is final once the transaction is included in a block.',
        },
      ],
    },
    sections: [
      {
        id: 'fees',
        heading: 'What a swap costs',
        body: 'Three things reduce what you receive:\n\n- **Pair fee:** PancakeSwap V2 pairs charge 0.25% per pair. A route through two pairs pays it twice. The app sends trades straight to the router and adds no fee of its own.\n- **Price impact:** your own trade moves the price of the pool. The smaller the pool, the larger the effect. [Calculate it](/tools/price-impact-calculator).\n- **Gas:** the [network fee](/documentation/gas-fees), paid in BNB even if the swap fails.',
      },
      {
        id: 'slippage',
        heading: 'Slippage and price impact',
        body: `**Slippage tolerance** is how far the price may move between your quote and the block that includes your trade. **Price impact** is how far your own trade moves the pool price. They are separate: raising the slippage tolerance does not lower the price impact.

${table(
  ['Setting or limit in the app', 'Value'],
  [
    ['Default slippage tolerance', '0.5%'],
    ['Default transaction deadline', '20 minutes'],
    ['Price impact that needs an extra confirmation', '10% or more'],
    ['Price impact that blocks the swap (outside expert mode)', 'Over 15%'],
  ],
)}

You can change the slippage tolerance and deadline in the settings on the swap form.`,
      },
      {
        id: 'example',
        heading: 'Example: minimum received',
        body: 'The quote says 200 tokens and the slippage tolerance is 0.5%. The minimum received is about 199 tokens. If the price moves so that the trade would return less than that, the transaction reverts: you keep the tokens you were selling and pay only gas.',
      },
    ],
    faq: [
      {
        question: 'Does PlantSwap have its own liquidity pools?',
        answer:
          'No. Swaps and new liquidity go through PancakeSwap V2 on BNB Smart Chain. PlantSwap provides the interface, the PLANT token and the farms that reward PLANT-BNB liquidity.',
      },
      {
        question: 'Do I need an account to swap?',
        answer: 'No. You need a wallet and BNB for gas. PlantSwap never holds the tokens you swap.',
      },
      {
        question: 'Why do I have to press Enable first?',
        answer:
          'BEP-20 tokens require the owner to approve a contract before it can spend them. BNB is the native coin and needs no approval.',
      },
    ],
    related: ['/documentation/swap-failed', '/documentation/how-to-add-liquidity', '/plant-token'],
  },
  {
    path: '/documentation/how-to-add-liquidity',
    intro:
      'Adding liquidity means depositing two tokens of equal value in a trading pair. You receive LP tokens that represent your share of the pair and use them to withdraw later. PlantSwap adds liquidity to PancakeSwap V2 pairs.',
    steps: {
      heading: 'Add liquidity',
      items: [
        { name: 'Open Liquidity', text: 'Go to **Trade → Liquidity**, or open [Add liquidity](/add) directly.' },
        {
          name: 'Choose the pair',
          text: 'Select both tokens. The app fills in the second amount so that the two sides have equal value at the pool price.',
        },
        { name: 'Enable the tokens', text: 'Approve each token that is not BNB. This is one transaction per token.' },
        {
          name: 'Supply',
          text: 'Press **Supply**, check the rates and your share of the pool, then **Confirm Supply**.',
        },
        {
          name: 'Find your LP tokens',
          text: 'The LP tokens arrive in your wallet. The position appears on the [Liquidity](/liquidity) page.',
        },
      ],
    },
    sections: [
      {
        id: 'remove',
        heading: 'Remove liquidity',
        body: '1. If the LP tokens are staked in a [farm](/farms), unstake them first.\n2. Open [Liquidity](/liquidity), select the pair and press **Remove**.\n3. Choose how much to withdraw, press **Enable**, then **Remove**.\n\nYou receive both tokens at the current ratio of the pool, so the amounts usually differ from what you deposited. If the pair does not appear, use **Import an existing pool**.',
      },
      {
        id: 'earnings',
        heading: 'What liquidity earns',
        body: `LP tokens earn part of the 0.25% fee paid on every swap in the pair. The fee stays in the pool, so it shows up as a larger withdrawal, not as a separate payment.

LP tokens of the **PLANT-BNB** pair can also be staked in the PlantSwap farm to earn PLANT. On ${SNAPSHOT_DATE} it was the only farm with rewards turned on. See [how to farm PLANT](/documentation/how-to-farm-plant).`,
      },
      {
        id: 'impermanent-loss',
        heading: 'The main risk: impermanent loss',
        body: 'When the price of one token changes against the other, the pool holds more of the token that fell and less of the one that rose. Your withdrawal is then worth less than if you had kept both tokens. A price that doubles or halves costs about 5.7% against holding. Test your own numbers in the [impermanent loss calculator](/tools/impermanent-loss-calculator).',
      },
    ],
    faq: [
      {
        question: 'Can I add liquidity with only one token?',
        answer:
          'Not on the Liquidity page, which needs both. The stake window of the PLANT-BNB farm has a **Convert any token** option that swaps, adds liquidity and stakes in a series of transactions.',
      },
      {
        question: 'Can I lose my LP tokens?',
        answer:
          'LP tokens are the claim on your deposit. If you send them to someone else, that person can withdraw the liquidity. Treat them like the tokens they represent.',
      },
    ],
    related: [
      '/documentation/how-to-farm-plant',
      '/tools/impermanent-loss-calculator',
      '/documentation/gardens-vs-farms',
    ],
  },
  {
    path: '/documentation/how-to-stake-plant',
    intro: `You stake PLANT in the **PLANT Garden**: open [Gardens](/gardens), enable PLANT once, choose an amount and confirm. The garden pays rewards in PLANT, has no deposit fee, and lets you unstake at any time. On ${SNAPSHOT_DATE} it received ${rewardShare(PID.plantGarden)} of the PLANT rewards created per block.`,
    steps: {
      heading: 'Stake PLANT step by step',
      items: [
        {
          name: 'Get PLANT',
          text: '[Buy PLANT](/documentation/how-to-buy-plant) on Swap or from the fixed price sale when it is open. Keep some BNB for gas.',
        },
        { name: 'Open Gardens', text: 'Go to **Earn → Gardens** and find the PLANT card.' },
        {
          name: 'Enable PLANT',
          text: 'Press **Enable** and confirm. This allows the MasterGardener contract to use your PLANT and is needed once.',
        },
        { name: 'Stake', text: 'Press **Stake**, enter an amount and confirm in the wallet.' },
        {
          name: 'Harvest or unstake',
          text: 'Press **Harvest** to receive the rewards. Unstaking also sends the pending rewards to your wallet.',
        },
      ],
    },
    sections: [
      {
        id: 'gardens',
        heading: 'Gardens and their fees',
        body: `${GARDENS_TABLE}

Read from the [MasterGardener contract](${MASTER_GARDENER_URL}) on ${SNAPSHOT_DATE}. A deposit fee is taken once, from the amount you deposit, and goes to the [Development Fund](/developmentfund).`,
      },
      {
        id: 'rewards',
        heading: 'How rewards are calculated',
        body: `MasterGardener creates ${snapshot.plantPerBlock} PLANT per block and shares it between pools by allocation points. Your part is your stake divided by everything staked in the same garden. The more PLANT others stake, the lower the rate for everyone.

Rewards do not compound by themselves. To compound, harvest and stake again. The [APR to APY calculator](/tools/apr-to-apy-calculator) shows what that is worth before gas.`,
      },
      {
        id: 'old-pools',
        heading: 'Do not use the old Pools',
        body: 'The three contracts on the [Pools](/pools) page stopped paying rewards on May 31, 2021. If you still have tokens there, [withdraw them](/documentation/withdraw-old-deposits). New deposits earn nothing.',
      },
      {
        id: 'voting',
        heading: 'Staked PLANT and voting',
        body: 'PlantSwap’s Snapshot space counts the PLANT in your wallet at the block when a proposal is created. PLANT that is staked at that moment is held by the contract, so it does not count. See [how voting works](/vote).',
      },
    ],
    faq: [
      {
        question: 'Is there a lock-up period for staking PLANT?',
        answer: 'No. The MasterGardener contract has no lock and no withdrawal fee. You pay only the network fee.',
      },
      {
        question: 'Can the PLANT staking rate change?',
        answer:
          'Yes. The rate moves with the PLANT price and the total staked. The contract owner can also change allocation points, as happened after the governance votes of December 2026.',
      },
    ],
    related: ['/documentation/gardens-vs-farms', '/plant-token', '/tools/apr-to-apy-calculator'],
  },
  {
    path: '/documentation/how-to-farm-plant',
    intro: `To farm PLANT, add liquidity to the PLANT-BNB pair, then stake the LP tokens on the [Farms](/farms) page. On ${SNAPSHOT_DATE} PLANT-BNB was the only farm earning rewards, with ${rewardShare(PID.plantBnbFarm)} of the PLANT created per block. It has no deposit fee.`,
    steps: {
      heading: 'Farm step by step',
      items: [
        {
          name: 'Prepare PLANT and BNB',
          text: 'You need equal value in both, plus BNB for gas. [Swap](/swap) for the one you are missing.',
        },
        {
          name: 'Get LP tokens',
          text: 'Follow [how to add liquidity](/documentation/how-to-add-liquidity) for the PLANT-BNB pair. The farm’s stake window can also do this for you with **I have both** or **Convert any token**.',
        },
        { name: 'Enable the farm', text: 'On [Farms](/farms), open PLANT-BNB LP V2, press **Enable** and confirm.' },
        { name: 'Stake the LP tokens', text: 'Press **Stake LP**, enter the amount and confirm.' },
        {
          name: 'Harvest, unstake, withdraw',
          text: 'Press **Harvest** to collect PLANT. To leave, unstake the LP tokens and then [remove the liquidity](/documentation/how-to-add-liquidity#remove).',
        },
      ],
    },
    sections: [
      {
        id: 'farms',
        heading: 'Which farms earn PLANT',
        body: `${FARMS_TABLE}

Read from the [MasterGardener contract](${MASTER_GARDENER_URL}) on ${SNAPSHOT_DATE}. A [governance vote](/vote#results) that closed on December 14, 2026 moved the farm rewards to PLANT-BNB. If you hold LP tokens in a farm without rewards, you can still unstake them.`,
      },
      {
        id: 'return',
        heading: 'What the return is made of',
        body: '- **PLANT rewards** from the farm.\n- **Trading fees** of the PLANT-BNB pair, which stay in the LP tokens.\n- **Minus impermanent loss** when PLANT and BNB prices move apart.\n- **Minus gas** for each transaction.\n\nThe APR on the farm card changes with the PLANT price, the liquidity staked and the reward share. It is not a promise.',
      },
      {
        id: 'v1',
        heading: 'Old V1 LP tokens',
        body: 'PLANT-BNB and PLANT-BUSD farms from early 2021 used PancakeSwap V1 LP tokens. They earn nothing now. Unstake them and remove the liquidity on PancakeSwap V1. See [how to withdraw old deposits](/documentation/withdraw-old-deposits#v1).',
      },
    ],
    faq: [
      {
        question: 'What is the difference between farming and staking PLANT?',
        answer:
          'Staking uses PLANT alone, in a Garden. Farming uses LP tokens made of PLANT and BNB, so it adds trading fees and the risk of impermanent loss. See [Gardens vs farms](/documentation/gardens-vs-farms).',
      },
      {
        question: 'Can I unstake LP tokens at any time?',
        answer: 'Yes. There is no lock and no withdrawal fee in the MasterGardener contract.',
      },
    ],
    related: ['/documentation/how-to-add-liquidity', '/tools/yield-farming-calculator', '/documentation/defi-risks'],
  },
  {
    path: '/documentation/gardens-vs-farms',
    intro:
      'In a **Garden** you deposit one token. In a **Farm** you deposit LP tokens made of two tokens. In a **Vertical Garden** you deposit one token that the contract also stakes on another platform. All three pay PLANT, but the fees and risks differ.',
    sections: [
      {
        id: 'comparison',
        heading: 'Side by side',
        body: `${table(
          ['', 'Garden', 'Farm', 'Vertical Garden', 'Collectibles Farm'],
          [
            [
              'You deposit',
              'One token, such as PLANT',
              'PLANT-BNB LP tokens',
              'One partner token, such as CAKE',
              'A PlantSwap Gardener NFT',
            ],
            [
              'Rewards',
              'PLANT',
              'PLANT, plus swap fees in the LP token',
              'PLANT, plus the partner reward if it still pays',
              'PLANT',
            ],
            ['Deposit fee', 'None for PLANT, 1% for BUSD, USDC and CAKE', 'None', '1%', 'See the farm card'],
            ['Cut of rewards', 'None', 'None', '15%', 'Part goes to burns and the Development Fund'],
            ['Impermanent loss', 'No', 'Yes', 'No', 'No'],
            [
              'Share of PLANT rewards',
              `${rewardShare(PID.plantGarden)} (PLANT Garden)`,
              rewardShare(PID.plantBnbFarm),
              `${rewardShare(PID.cakeVerticalGarden)} (CAKE)`,
              rewardShare(PID.collectiblesFarm),
            ],
            ['Status', 'Open', 'Open', 'Beta', 'Beta'],
          ],
        )}

Reward shares were read on-chain on ${SNAPSHOT_DATE}. A larger share does not mean a higher rate for you: the rate also depends on how much is staked.`,
      },
      {
        id: 'which-one',
        heading: 'Which one fits what you hold',
        body: '- **You hold only PLANT:** the [PLANT Garden](/gardens). No second token and no impermanent loss.\n- **You hold PLANT and BNB, and accept that the ratio will change:** the [PLANT-BNB farm](/farms).\n- **You hold CAKE:** compare the [CAKE Vertical Garden](/verticalgardens) with staking CAKE on PancakeSwap itself. The vertical garden takes a 1% deposit fee and 15% of the rewards.\n- **You own a Gardener NFT:** the [Collectibles Farm](/collectiblesfarms).\n\nEvery option exposes you to the PLANT price, because rewards are paid in PLANT.',
      },
      {
        id: 'allocation',
        heading: 'Where the PLANT rewards go',
        body: `${ALLOCATIONS_TABLE}

Total: ${snapshot.totalAllocPoint.toLocaleString('en-US')} allocation points at block ${snapshot.block.toLocaleString('en-US')} (${SNAPSHOT_DATE}).`,
      },
      {
        id: 'vertical-gardens',
        heading: 'Vertical gardens',
        body: VERTICAL_GARDENS_TABLE,
      },
    ],
    faq: [
      {
        question: 'Which PlantSwap product has no impermanent loss?',
        answer:
          'Gardens, Vertical Gardens and Collectibles Farms, because you deposit a single asset. Only farms use two-token LP positions.',
      },
      {
        question: 'What happened to PlantSwap Pools?',
        answer: 'The original pools ended on May 31, 2021. Gardens replaced them for staking PLANT.',
      },
    ],
    related: ['/documentation/how-to-stake-plant', '/documentation/how-to-farm-plant', '/documentation/defi-risks'],
  },
  {
    path: '/documentation/swap-failed',
    intro:
      'Most failed swaps come from a price that moved more than your slippage tolerance, a missing approval, or too little BNB for gas. A failed swap does not take the tokens you were selling; you only pay the network fee. Find your message below.',
    sections: [
      {
        id: 'errors',
        heading: 'Error messages and fixes',
        body: table(
          ['Message', 'What it means', 'What to do'],
          [
            [
              '`INSUFFICIENT_OUTPUT_AMOUNT`',
              'You would have received less than the minimum. The price moved past your slippage tolerance.',
              'Refresh the quote and retry. Trade a smaller amount, or raise the tolerance slightly.',
            ],
            [
              '`EXCESSIVE_INPUT_AMOUNT`',
              'You set the amount to receive, and it now costs more than your maximum.',
              'Refresh the quote, or enter the amount to sell instead.',
            ],
            [
              '`EXPIRED`',
              'The transaction was confirmed after the deadline, 20 minutes by default.',
              'Start again and confirm soon after. Check that the clock of your device is right.',
            ],
            [
              '`TRANSFER_FROM_FAILED`',
              'The router could not take the token from your wallet: low balance, no approval, or a token that blocks transfers.',
              'Check the balance, press **Enable** again, and look up the token on BscScan.',
            ],
            [
              '`Pancake: K`',
              'The pool received less than expected. Common with tokens that charge a fee on transfer.',
              'Raise the slippage tolerance above the token’s fee, or enter the amount to sell instead of the amount to receive.',
            ],
            [
              'Insufficient funds for gas',
              'The wallet has too little BNB for the network fee.',
              'Add BNB on BNB Smart Chain and keep a small reserve.',
            ],
            [
              'Price Impact Too High',
              'Your trade would move the pool price by more than 15%.',
              'Split the trade or choose a pair with more liquidity.',
            ],
            [
              'Transaction rejected',
              'The request was refused in the wallet.',
              'Retry and approve it if the details are right.',
            ],
          ],
        ),
      },
      {
        id: 'check-transaction',
        heading: 'Check what happened on BscScan',
        body: '1. Copy the transaction hash from your wallet.\n2. Open it on [BscScan](https://bscscan.com).\n3. Read **Status**. *Fail* means the swap was reverted and the reason is shown next to it. *Pending* means it is not in a block yet.\n4. If BscScan does not find the hash, the transaction was never sent.',
      },
      {
        id: 'slippage',
        heading: 'How much slippage tolerance to use',
        body: 'The default is 0.5%. Raise it in small steps, and only when the message is about the output amount. A high tolerance lets the trade settle at a much worse price and makes it a better target for bots that trade around it. If a token only trades with a very high tolerance, find out why before you buy it.',
      },
      {
        id: 'cannot-sell',
        heading: 'You can buy a token but not sell it',
        body: 'Some token contracts block sales on purpose. This is known as a honeypot, and changing the slippage tolerance does not help. Before you buy an unknown token, check on BscScan that other holders have been able to sell it. See [how to check a token](/documentation/check-a-token).',
      },
    ],
    faq: [
      {
        question: 'Do I get my tokens back after a failed swap?',
        answer:
          'They never left your wallet. A reverted transaction undoes every token movement. The BNB spent on gas is not refunded.',
      },
      {
        question: 'Why is my swap pending for a long time?',
        answer:
          'The gas price may be too low. Speed the transaction up in your wallet, or cancel it, before you send another one.',
      },
    ],
    related: [
      '/documentation/how-to-swap-tokens',
      '/documentation/add-bnb-smart-chain-to-metamask',
      '/documentation/glossary',
    ],
  },
  {
    path: '/documentation/defi-risks',
    intro:
      'You can lose money on PlantSwap through price moves, impermanent loss, contract bugs or approving the wrong site. The project describes itself as an experiment in active development. This page lists the specific risks and how to check each one yourself.',
    sections: [
      {
        id: 'contracts',
        heading: 'Contract and owner risk',
        body: `PlantSwap publishes its [contract source](${CONTRACTS_REPO}), and you can read the deployed addresses on the [contracts page](/documentation/contracts). According to the published MasterGardener source:

- The owner can add pools, change the reward share of a pool, change the emission rate, and set deposit fees.
- It has no function that lets the owner move the tokens users have staked.
- It includes an emergency withdrawal that returns your stake without the pending rewards.

Vertical Gardens are labelled beta and carry more risk. According to the published source, their admin, the PlantSwap main wallet, can freeze deposits and withdrawals, and can withdraw the staked tokens to itself. The source describes these functions as a way to rescue stuck tokens during the beta. Nothing in the contract limits them to that.

**Audits:** the [roadmap](/roadmap) lists audits as upcoming work, and this site does not link to a published audit report. Treat the contracts as unaudited.`,
      },
      {
        id: 'inflation',
        heading: 'PLANT has no maximum supply',
        body: `New PLANT is created with every block, and the token contract has no cap. Burns remove part of it. If the supply grows faster than demand, the price falls, and rewards paid in PLANT are worth less. The [PLANT token page](/plant-token#supply) shows the supply, the burned amount and the emission.`,
      },
      {
        id: 'liquidity',
        heading: 'Price and liquidity risk',
        body: 'PLANT trades in a small market. A sale that is large compared with the pool moves the price against you, so check the price impact before you confirm. If you provide liquidity, prices that move apart also cause [impermanent loss](/tools/impermanent-loss-calculator).',
      },
      {
        id: 'approvals',
        heading: 'Approvals and phishing',
        body: `- Type **plantswap.finance** yourself or use a bookmark. Do not follow links in direct messages.
- PlantSwap never asks for a seed phrase or private key.
- Compare the PLANT address with ${PLANT_ADDRESS} before you buy.
- An approval lets a contract spend a token until you revoke it. See [how to revoke approvals](/documentation/revoke-token-approvals).`,
      },
      {
        id: 'before-you-start',
        heading: 'Checklist before you deposit',
        body: '1. Read the deposit fee on the card.\n2. Check that the pool still earns PLANT.\n3. Try a small amount first, including the withdrawal.\n4. Keep BNB for the transactions needed to leave.\n5. Deposit only what you can afford to lose.',
      },
    ],
    faq: [
      {
        question: 'Is PlantSwap audited?',
        answer:
          'This site does not link to an audit report, and the roadmap lists audits as upcoming work. The contract source is public, so you can review it.',
      },
      {
        question: 'Does PlantSwap hold my tokens?',
        answer:
          'Swaps go from your wallet through the router and back. Staked tokens are held by a smart contract until you withdraw them. PlantSwap has no account system that holds balances.',
      },
    ],
    related: [
      '/documentation/check-a-token',
      '/documentation/revoke-token-approvals',
      '/documentation/contracts',
      '/plant-token',
    ],
  },
]
