import { PLANT_ADDRESS, SNAPSHOT_DATE, addressLink, bscScan, formatNumber, snapshot, table } from './facts'
import contracts from '../constants/contracts'
import verticalGardens from '../constants/verticalGardens'
import type { PageContent } from './types'

const CAKE_VERTICAL_GARDEN = verticalGardens.find(({ isFinished }) => !isFinished).verticalGardenContractAddress[56]

/** Guides about using BNB Smart Chain tokens safely, with PlantSwap as the example. */
export const SAFETY_GUIDES: PageContent[] = [
  {
    path: '/documentation/revoke-token-approvals',
    intro:
      'To revoke a token approval on BNB Smart Chain, open the [BscScan approval checker](https://bscscan.com/tokenapprovalchecker), connect your wallet, find the contract and press **Revoke**. It is a normal transaction that costs a small network fee and moves no tokens. Withdraw from Vertical Gardens first, because they need the approval.',
    steps: {
      heading: 'Revoke an approval on BscScan',
      items: [
        {
          name: 'Open the approval checker',
          text: 'Go to [bscscan.com/tokenapprovalchecker](https://bscscan.com/tokenapprovalchecker) and enter your wallet address. You can look without connecting.',
        },
        {
          name: 'Read the list',
          text: 'Each line shows a token, the contract that may spend it and the amount allowed. “Unlimited” means the contract may take any amount of that token.',
        },
        {
          name: 'Decide what to remove',
          text: 'Compare the contract with the table on this page and with the sites you use. Remove what you do not recognize or no longer need.',
        },
        {
          name: 'Revoke',
          text: 'Connect the wallet, press **Revoke** and confirm. The approval is set to zero once the transaction is in a block.',
        },
      ],
    },
    sections: [
      {
        id: 'plantswap-approvals',
        heading: 'Approvals PlantSwap asks for',
        body: `${table(
          ['Where you press Enable', 'Contract that gets permission', 'Address'],
          [
            ['Swap and Liquidity', 'PancakeSwap V2 router', addressLink('0x10ED43C718714eb63d5aA57B78B54704E256024E')],
            ['Farms and Gardens', 'MasterGardener', addressLink(contracts.masterGardener[56])],
            ['CAKE Vertical Garden', 'Vertical garden contract', addressLink(CAKE_VERTICAL_GARDEN)],
            ['Fixed price sale', 'Sale contract', addressLink(contracts.plantswapFixedPriceSale[56])],
          ],
        )}

Swap, liquidity, farms, gardens and vertical gardens ask for an unlimited amount, so that you approve once per token. The fixed price sale asks only for the cost of your order. Many wallets let you lower the amount before you sign.`,
      },
      {
        id: 'staked-tokens',
        heading: 'What happens to staked tokens',
        body: '- **Farms and Gardens:** revoking does not touch your stake. You can still harvest and unstake, and you only approve again to stake more.\n- **Vertical Gardens:** unstake first. The contract checks that your approvals still cover the stake, and the PLANT it pays, before it lets you withdraw. If you already revoked it, press **Enable** again.\n- **Swap:** nothing to lose. The next swap of that token asks for a new approval.',
      },
      {
        id: 'when',
        heading: 'When to revoke',
        body: 'Revoke at once if you approved a site you do not trust. Otherwise, clean up when you stop using an app, or when a project announces a contract problem. Disconnecting a wallet from a site is not the same thing: it hides your address from the site but leaves every approval in place.\n\nIf someone has your seed phrase, revoking does not help. Move what is left to a new wallet.',
      },
    ],
    faq: [
      {
        question: 'How much does it cost to revoke an approval on BSC?',
        answer:
          'About the same as an approval, one of the cheapest contract calls. See the measured figures on [gas fees](/documentation/gas-fees).',
      },
      {
        question: 'Can a contract take my tokens after I revoke?',
        answer:
          'Not the token you revoked, from that contract. Other approvals stay active, so check each token and each contract.',
      },
      {
        question: 'Do approvals expire on their own?',
        answer: 'No. A BEP-20 approval has no end date. It stays until it is used up or changed.',
      },
    ],
    related: ['/documentation/defi-risks', '/documentation/check-a-token', '/documentation/contracts'],
  },
  {
    path: '/documentation/check-a-token',
    intro:
      'Before you buy a BEP-20 token, check five things on BscScan: the exact contract address, whether the source code is verified, who can create more tokens, whether holders have been able to sell, and how much liquidity there is. None of them proves a token is safe, but each can show that it is not.',
    steps: {
      heading: 'Check a token in five steps',
      items: [
        {
          name: 'Get the address from the project itself',
          text: 'Copy it from the project’s own website, not from a chat message, an ad or a search in a wallet. Names and symbols can be copied by anyone.',
        },
        {
          name: 'Open the address on BscScan',
          text: 'On the **Contract** tab, a green mark means the source code matches what is deployed. If the code is not verified, nobody can read what the token does.',
        },
        {
          name: 'Look for owner powers',
          text: 'In **Read Contract**, look for **owner**. Then search the code for functions that create tokens, stop transfers, block addresses or change a tax.',
        },
        {
          name: 'Look at sales and holders',
          text: 'In the token’s transfers, check that ordinary wallets have sent tokens back to the pair, which is what a sale looks like. Then open **Holders** to see whether a few wallets own most of the supply.',
        },
        {
          name: 'Measure the liquidity',
          text: 'Find how much BNB or stablecoin the trading pair holds. If your order is large next to that amount, you will move the price. The [price impact calculator](/tools/price-impact-calculator) shows by how much.',
        },
      ],
    },
    sections: [
      {
        id: 'example',
        heading: 'Worked example: PLANT',
        body: `The same five checks on PlantSwap’s own token, on ${SNAPSHOT_DATE}. Some of the answers are risks, and you should read them that way.

${table(
  ['Check', 'What you find for PLANT', 'What it means'],
  [
    ['Address', addressLink(PLANT_ADDRESS, 'token'), 'Same as on the [PLANT token page](/plant-token)'],
    [
      'Who can create tokens',
      `The owner is the [MasterGardener contract](${bscScan(contracts.masterGardener[56])}), not a person’s wallet`,
      'New PLANT comes only from rewards, but whoever owns MasterGardener can change the emission rate',
    ],
    ['Maximum supply', 'None', 'The supply keeps growing. This is a real risk for the price'],
    ['Tax or blocklist', 'None in the published source', 'A transfer sends the full amount'],
    [
      'Liquidity',
      `${snapshot.plantBnbPool.bnb} BNB and ${formatNumber(snapshot.plantBnbPool.plant)} PLANT in the PLANT-BNB pair`,
      'A small market. A large order moves the price a lot',
    ],
    [
      'Audit',
      'No report is linked on this site',
      'Treat the contracts as [unaudited](/documentation/defi-risks#contracts)',
    ],
  ],
)}`,
      },
      {
        id: 'warning-signs',
        heading: 'Warning signs',
        body: '- **You can buy but not sell.** This is a honeypot. Raising the slippage tolerance does not fix it.\n- **It only trades with a very high slippage tolerance.** The token probably takes a tax on every transfer.\n- **It appeared in your wallet by itself.** Do not try to sell it, and do not visit the website in its name. The aim is to make you approve a harmful contract.\n- **One wallet holds the liquidity.** Its owner can withdraw it and leave the token with no market.\n- **The code is not verified.** There is nothing to check.',
      },
      {
        id: 'plantswap-warnings',
        heading: 'What PlantSwap shows you',
        body: 'If you paste the address of a token that is not in the app’s lists, PlantSwap marks it **Unknown Source** and asks you to confirm before you import it. The app does not check the code of the token for you.',
      },
    ],
    faq: [
      {
        question: 'Is a token on PlantSwap or PancakeSwap safe because it is listed?',
        answer:
          'No. Anyone can create a token and a trading pair, and any pair can be traded by address. A list makes a token easier to find. It is not a review.',
      },
      {
        question: 'How do I find the real PLANT token?',
        answer: `Compare the full address with ${PLANT_ADDRESS}. A token with any other address is not PlantSwap’s PLANT, even if the name is the same.`,
      },
    ],
    related: ['/documentation/defi-risks', '/documentation/revoke-token-approvals', '/documentation/swap-failed'],
  },
]
