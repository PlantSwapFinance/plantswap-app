import contracts from '../constants/contracts'
import pools from '../constants/pools'
import {
  BURN_ADDRESS,
  BURN_ISOLATED_WALLET,
  BURN_WALLET,
  DEVELOPMENT_FUND_WALLET,
  OPERATING_DEV_WALLET,
  OPERATING_MAIN_WALLET,
  PLANTSWAP_MAIN_WALLET,
  TREE_PLANTING_WALLET,
} from '../constants/fundWallets'
import {
  ALLOCATIONS_TABLE,
  FARMS_TABLE,
  PID,
  PLANT_ADDRESS,
  PLANT_PER_DAY,
  SNAPSHOT_DATE,
  SUPPLY,
  VERTICAL_GARDENS_TABLE,
  addressLink,
  bscScan,
  formatNumber,
  rewardShare,
  snapshot,
  table,
} from './facts'
import type { PageContent } from './types'

export const REFERENCE: PageContent[] = [
  {
    path: '/plant-token',
    intro: `PLANT is the BEP-20 token of PlantSwap on BNB Smart Chain. Its contract address is **${PLANT_ADDRESS}**. PLANT is paid as a reward in PlantSwap gardens and farms, and holding it in a wallet gives voting power on Snapshot.`,
    sections: [
      {
        id: 'facts',
        heading: 'PLANT at a glance',
        body: `${table(
          ['Property', 'Value'],
          [
            ['Name and symbol', 'PlantSwap (PLANT)'],
            ['Network', 'BNB Smart Chain, chain ID 56'],
            ['Standard', 'BEP-20'],
            ['Decimals', '18'],
            ['Contract', addressLink(PLANT_ADDRESS, 'token')],
            ['Launch', 'April 2021'],
            ['Maximum supply', 'None'],
            ['Who can create PLANT', `Only the [MasterGardener contract](${bscScan(contracts.masterGardener[56])})`],
          ],
        )}

Always compare the full address, not only the first and last characters.`,
      },
      {
        id: 'uses',
        heading: 'What PLANT is used for',
        body: '- **Rewards:** [gardens](/gardens), [farms](/farms), [vertical gardens](/verticalgardens) and the [Collectibles Farm](/collectiblesfarms) pay PLANT.\n- **Staking:** the [PLANT Garden](https://docs.plantswap.finance/guides/how-to-stake-plant) pays PLANT for staking PLANT.\n- **Voting:** one PLANT in your wallet is one vote on [governance proposals](/vote).\n- **Community features:** creating a PlantSwap profile costs PLANT.',
      },
      {
        id: 'supply',
        heading: 'Supply, emission and burns',
        body: `${table(
          ['Measure', `On ${SNAPSHOT_DATE}`],
          [
            ['Total supply created', `${SUPPLY.total} PLANT`],
            ['Held by the burn address', `${SUPPLY.burned} PLANT`],
            ['Supply outside the burn address', `${SUPPLY.outsideBurnAddress} PLANT`],
            ['Emission', `${snapshot.plantPerBlock} PLANT per block`],
            [
              'Emission per day',
              `About ${formatNumber(PLANT_PER_DAY)} PLANT at ${snapshot.blockTimeSeconds} seconds per block`,
            ],
          ],
        )}

Source: the [PLANT](${bscScan(PLANT_ADDRESS, 'token')}) and [MasterGardener](${bscScan(contracts.masterGardener[56])}) contracts at block ${formatNumber(snapshot.block)}. The [home page](/) shows live figures.

When rewards are paid, the contract creates 10% more PLANT on top for the [Development Fund](/developmentfund). Tokens are burned by sending them to [the burn address](${bscScan(SUPPLY.burnAddress)}), which nobody controls. ${rewardShare(PID.burnPool)} of the reward points belong to a pool reserved for burning PLANT.`,
      },
      {
        id: 'distribution',
        heading: 'Where new PLANT goes',
        body: `${ALLOCATIONS_TABLE}

Governance changes this split. The [results of past votes](/vote#results) show the proposals behind it.`,
      },
      {
        id: 'get-plant',
        heading: 'How to get PLANT',
        body: '- **Swap** another token for PLANT on [PlantSwap Swap](/swap?outputCurrency=0x58BA5Bd8872ec18BD360a9592149daed2fC57c69).\n- **Fixed price sale:** buy PLANT collected by the Foundation with BUSD, USDT or USDC on the [sale page](/foundation/buy), while it is open and stock lasts.\n- **Earn it** in a [garden](https://docs.plantswap.finance/guides/how-to-stake-plant) or a [farm](https://docs.plantswap.finance/guides/how-to-farm-plant).\n\nThe full steps are in [how to buy PLANT](https://docs.plantswap.finance/guides/how-to-buy-plant). PLANT’s price can fall sharply. Read the [risks](https://docs.plantswap.finance/guides/defi-risks) first.',
      },
      {
        id: 'add-to-wallet',
        heading: 'Add PLANT to MetaMask',
        body: `1. Switch the wallet to [BNB Smart Chain](https://docs.plantswap.finance/guides/add-bnb-smart-chain-to-metamask).
2. Choose to import a token.
3. Paste ${PLANT_ADDRESS}. The symbol PLANT and 18 decimals should fill in.
4. Confirm the import.`,
      },
    ],
    faq: [
      {
        question: 'What is the PLANT token contract address?',
        answer: `The PLANT contract address on BNB Smart Chain is ${PLANT_ADDRESS}. A token with another address is not PlantSwap’s PLANT.`,
      },
      {
        question: 'Does PLANT have a maximum supply?',
        answer:
          'No. The contract has no cap. New PLANT is created with each block as rewards, and burns take part of it out of circulation.',
      },
      {
        question: 'Is there a tax on PLANT transfers?',
        answer:
          'The published PLANT contract is a standard BEP-20 token with no transfer fee. Pair fees and gas still apply when you swap.',
      },
    ],
    related: [
      'https://docs.plantswap.finance/guides/how-to-buy-plant',
      'https://docs.plantswap.finance/guides/how-to-stake-plant',
      '/developmentfund',
      '/documentation/contracts',
    ],
  },
  {
    path: '/documentation/contracts',
    intro:
      'These are the BNB Smart Chain addresses the PlantSwap app uses. Check an address here before you approve a transaction or import a token. Each one links to BscScan, where you can read its code and transactions.',
    sections: [
      {
        id: 'core',
        heading: 'Core contracts',
        body: table(
          ['Contract', 'What it does', 'Address'],
          [
            ['PLANT token', 'The BEP-20 token', addressLink(PLANT_ADDRESS, 'token')],
            [
              'MasterGardener',
              'Holds staked tokens for farms and gardens, and creates PLANT rewards',
              addressLink(contracts.masterGardener[56]),
            ],
            ['Fixed price sale', 'Sells PLANT for stablecoins', addressLink(contracts.plantswapFixedPriceSale[56])],
            [
              'Foundation non-profit registry',
              'Stores non-profit proposals',
              addressLink(contracts.plantswapFoundationNonProfit[56]),
            ],
            [
              'PancakeSwap V2 router',
              'Runs swaps and liquidity. It belongs to PancakeSwap, not PlantSwap',
              addressLink('0x10ED43C718714eb63d5aA57B78B54704E256024E'),
            ],
          ],
        ),
      },
      { id: 'farms', heading: 'Farm LP tokens', body: FARMS_TABLE },
      { id: 'vertical-gardens', heading: 'Vertical garden contracts', body: VERTICAL_GARDENS_TABLE },
      {
        id: 'nft',
        heading: 'Collectibles and profiles',
        body: table(
          ['Contract', 'What it does', 'Address'],
          [
            [
              'PlantSwap Gardeners',
              'The Gardener NFT collection (symbol PSG)',
              addressLink(contracts.plantswapGardeners[56]),
            ],
            ['Collectibles Farm', 'Stakes Gardener NFTs', addressLink('0x0A9497cA5E87853859594f2428fA0Ba509827971')],
            ['Gardeners Profile', 'User profiles and teams', addressLink(contracts.plantswapProfile[56])],
            ['Gardening School', 'Minted the first five Gardeners', addressLink(contracts.gardeningSchoolNft[56])],
          ],
        ),
      },
      {
        id: 'finished-pools',
        heading: 'Finished pools',
        body: `These contracts stopped paying rewards on May 31, 2021. They are listed so that you can withdraw old deposits.

${table(
  ['Pool', 'Address'],
  pools.map(({ stakingToken, earningToken, contractAddress }) => [
    `Stake ${stakingToken.symbol}, earn ${earningToken.symbol}`,
    addressLink(contractAddress[56]),
  ]),
)}`,
      },
      {
        id: 'wallets',
        heading: 'Fund, burn and operating wallets',
        body: table(
          ['Wallet', 'Address'],
          [
            ['Development Fund', addressLink(DEVELOPMENT_FUND_WALLET)],
            ['Tree planting', addressLink(TREE_PLANTING_WALLET)],
            ['Burn wallet', addressLink(BURN_WALLET)],
            ['Buy back and burn', addressLink(BURN_ISOLATED_WALLET)],
            ['Burn address (no owner)', addressLink(BURN_ADDRESS)],
            ['Operating expenses', addressLink(OPERATING_MAIN_WALLET)],
            ['Deployment and testing', addressLink(OPERATING_DEV_WALLET)],
            ['PlantSwap main wallet, owner of MasterGardener', addressLink(PLANTSWAP_MAIN_WALLET)],
          ],
        ),
      },
      {
        id: 'source',
        heading: 'Source code',
        body: 'The Solidity files are in the [contracts repository](https://github.com/PlantSwapFinance/plantswapfinance-contracts), and the app is in the [frontend repository](https://github.com/PlantSwapFinance/plantswap-app). To report a security problem, use the [contact form](/contact-us) and put “Security” in the subject.',
      },
    ],
    related: [
      '/documentation/developers',
      '/plant-token',
      'https://docs.plantswap.finance/guides/defi-risks',
      '/developmentfund',
    ],
  },
  {
    path: '/documentation/glossary',
    intro:
      'Plain definitions of the words you meet on PlantSwap and other BNB Smart Chain apps. Each term says how it applies on PlantSwap and links to the page that covers it.',
    terms: [
      {
        id: 'allocation-points',
        term: 'Allocation points',
        definition: `The number that sets how much of each block’s PLANT goes to a pool. A pool with 210 of 2,050 points gets about 10% of the rewards. See the [current split](/plant-token#distribution).`,
      },
      {
        id: 'amm',
        term: 'AMM (automated market maker)',
        definition:
          'An exchange that prices trades from the balance of two tokens in a pool instead of an order book. PancakeSwap V2, which PlantSwap [swaps](/swap) use, is an AMM.',
      },
      {
        id: 'apr',
        term: 'APR',
        definition:
          'Annual percentage rate: the yearly return without compounding. On farms and gardens it changes with prices and the amount staked.',
      },
      {
        id: 'apy',
        term: 'APY',
        definition:
          'Annual percentage yield: the yearly return when rewards are staked again. Convert between them with the [APR to APY calculator](/tools/apr-to-apy-calculator).',
      },
      {
        id: 'bep-20',
        term: 'BEP-20',
        definition:
          'The token standard of BNB Smart Chain, compatible with Ethereum’s ERC-20. PLANT is a BEP-20 token.',
      },
      {
        id: 'bnb-smart-chain',
        term: 'BNB Smart Chain (BSC)',
        definition:
          'The blockchain PlantSwap runs on, with chain ID 56. It was called Binance Smart Chain until 2022. [Add it to MetaMask](https://docs.plantswap.finance/guides/add-bnb-smart-chain-to-metamask).',
      },
      {
        id: 'burn',
        term: 'Burn',
        definition:
          'Sending tokens to an address nobody controls, which takes them out of circulation. PlantSwap assigns 45% of the [Development Fund](/developmentfund) to PLANT burns.',
      },
      {
        id: 'deposit-fee',
        term: 'Deposit fee',
        definition:
          'A percentage taken once when you stake. The BUSD, USDC and CAKE gardens charge 1%. The PLANT Garden and the farms charge none.',
      },
      {
        id: 'development-fund',
        term: 'Development Fund',
        definition:
          'The PlantSwap wallet that receives deposit fees and a share of new PLANT. It is split 45% tree planting, 45% burns and 10% operating expenses. [See the fund](/developmentfund).',
      },
      {
        id: 'emission',
        term: 'Emission',
        definition: `The rate at which new tokens are created. PLANT’s is ${snapshot.plantPerBlock} per block, shared between all pools.`,
      },
      {
        id: 'farm',
        term: 'Farm',
        definition:
          'A contract pool where you stake LP tokens to earn PLANT. [How farming works](https://docs.plantswap.finance/guides/how-to-farm-plant).',
      },
      {
        id: 'garden',
        term: 'Garden',
        definition:
          'PlantSwap’s name for staking a single token to earn PLANT. [How to stake PLANT](https://docs.plantswap.finance/guides/how-to-stake-plant).',
      },
      {
        id: 'gardener',
        term: 'Gardener (NFT)',
        definition:
          'A PlantSwap [collectible](/collectibles), an NFT on BNB Smart Chain. The word is also used for members of the PlantSwap community.',
      },
      {
        id: 'gas',
        term: 'Gas',
        definition:
          'The network fee for a transaction, paid in BNB on BNB Smart Chain. It is charged even when a transaction fails. [What each action costs](/documentation/gas-fees).',
      },
      {
        id: 'harvest',
        term: 'Harvest',
        definition: 'To collect the rewards you have earned from a farm or garden. Your stake stays in place.',
      },
      {
        id: 'impermanent-loss',
        term: 'Impermanent loss',
        definition:
          'The shortfall of a liquidity position against holding the same two tokens, caused by a change in their relative price. [Calculate it](/tools/impermanent-loss-calculator).',
      },
      {
        id: 'liquidity-pool',
        term: 'Liquidity pool',
        definition:
          'The two token balances that traders swap against. Anyone can [add liquidity](https://docs.plantswap.finance/guides/how-to-add-liquidity) and earn part of the swap fees.',
      },
      {
        id: 'lp-token',
        term: 'LP token',
        definition:
          'The token you receive for adding liquidity. It represents your share of the pair, can be staked in a farm, and is needed to withdraw.',
      },
      {
        id: 'mastergardener',
        term: 'MasterGardener',
        definition:
          'The PlantSwap contract that holds staked tokens and creates PLANT rewards. Its address is on the [contracts page](/documentation/contracts#core).',
      },
      {
        id: 'price-impact',
        term: 'Price impact',
        definition:
          'How much your own trade moves the pool price. [Calculate it](/tools/price-impact-calculator). PlantSwap asks for an extra confirmation from 10% and blocks swaps over 15% outside expert mode.',
      },
      {
        id: 'slippage-tolerance',
        term: 'Slippage tolerance',
        definition:
          'The largest price change you accept between the quote and the trade. The default on PlantSwap is 0.5%. [Details](https://docs.plantswap.finance/guides/how-to-swap-tokens#slippage).',
      },
      {
        id: 'snapshot',
        term: 'Snapshot',
        definition:
          'A voting platform where token holders sign votes without paying gas. PlantSwap [governance](/vote) uses the plantswap.eth space.',
      },
      {
        id: 'token-approval',
        term: 'Token approval',
        definition:
          'Permission for a contract to spend one of your tokens. The app shows it as **Enable**. It stays active until you [revoke it](https://docs.plantswap.finance/guides/revoke-token-approvals).',
      },
      {
        id: 'vertical-garden',
        term: 'Vertical Garden',
        definition:
          'A PlantSwap contract that stakes your token on another platform and in MasterGardener at the same time. [Open Vertical Gardens](/verticalgardens).',
      },
      {
        id: 'wrapped-bnb',
        term: 'WBNB (wrapped BNB)',
        definition:
          'A BEP-20 version of BNB, always exchangeable 1:1. Trading pairs hold WBNB because BNB itself is not a BEP-20 token.',
      },
    ],
    sections: [],
    related: [
      'https://docs.plantswap.finance/guides/gardens-vs-farms',
      'https://docs.plantswap.finance/guides/how-to-swap-tokens',
      '/plant-token',
    ],
  },
]
