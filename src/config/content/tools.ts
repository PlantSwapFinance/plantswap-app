import { aprToApy, getImpermanentLoss } from '../../utils/calculators'
import { formatNumber, table } from './facts'
import type { PageContent } from './types'

const PRICE_RATIOS = [1.25, 1.5, 2, 3, 4, 5, 10]
const APRS = [5, 10, 20, 50, 100, 200]

const percent = (value: number, digits = 1) => `${formatNumber(value, digits)}%`

export const TOOLS: PageContent[] = [
  {
    path: '/tools/impermanent-loss-calculator',
    tool: 'impermanent-loss',
    intro:
      'Impermanent loss is the gap between keeping two tokens in a 50/50 liquidity pool and simply holding them. It depends only on how far their prices move apart: if one token doubles against the other, the pool is worth 5.7% less than holding, before fees.',
    sections: [
      {
        id: 'table',
        heading: 'Impermanent loss by price change',
        body: `${table(
          ['One token against the other', 'Loss compared with holding'],
          PRICE_RATIOS.map((ratio) => [
            `${formatNumber(ratio, 2)}× up, or down to ${formatNumber(100 / ratio, 1)}%`,
            percent(-getImpermanentLoss(ratio) * 100),
          ]),
        )}

A rise and the matching fall give the same loss: a price that doubles and a price that halves both cost 5.7%.`,
      },
      {
        id: 'formula',
        heading: 'Formula',
        body: '`impermanent loss = 2 × √r ÷ (1 + r) − 1`\n\nHere *r* is the price of token A against token B now, divided by the same price when you deposited. It applies to 50/50 constant product pools such as PancakeSwap V2. It does not apply to stable pools or to concentrated liquidity (V3).',
      },
      {
        id: 'example',
        heading: 'Worked example',
        body: 'You deposit $1,000: $500 of token A and $500 of token B. Token A doubles and token B does not move.\n\n- Holding both would be worth $1,000 + $500 = $1,500.\n- The price ratio is 2, so the loss is 5.72%.\n- The pool position is worth about $1,414, which is $86 less than holding.\n\nThe position still gained $414. Impermanent loss compares it with holding, not with your deposit.',
      },
      {
        id: 'fees-and-rewards',
        heading: 'What fees and rewards change',
        body: 'The calculator leaves out swap fees and farm rewards. If they add up to more than the loss, providing liquidity did better than holding. For a [PlantSwap farm](/farms), compare the loss with the PLANT you harvested plus the fees that stayed in the LP tokens. Remember that the PLANT price also moves.',
      },
    ],
    faq: [
      {
        question: 'When does impermanent loss become permanent?',
        answer:
          'When you withdraw. If the two prices return to the ratio you deposited at, the loss disappears. If you withdraw before that, it is realised.',
      },
      {
        question: 'Can both tokens go up and still cause impermanent loss?',
        answer:
          'Yes, if one rises more than the other. Only the relative price matters. If both rise by the same percentage, there is none.',
      },
      {
        question: 'Does staking a single token have impermanent loss?',
        answer:
          'No. It needs a two-token position. In a [garden](/gardens) you stake one token, so the risk is its price.',
      },
    ],
    related: [
      '/documentation/how-to-add-liquidity',
      '/documentation/how-to-farm-plant',
      '/tools/apr-to-apy-calculator',
    ],
  },
  {
    path: '/tools/apr-to-apy-calculator',
    tool: 'apr-to-apy',
    intro:
      'APR is the yearly rate without compounding. APY includes the effect of staking your rewards again. A 100% APR becomes about 171% APY when compounded daily. Enter a rate and how often you compound to convert it.',
    sections: [
      {
        id: 'table',
        heading: 'APR to APY conversion table',
        body: table(
          ['APR', 'APY, monthly', 'APY, weekly', 'APY, daily'],
          APRS.map((apr) => [`${apr}%`, ...[12, 52, 365].map((times) => percent(aprToApy(apr, times), 2))]),
        ),
      },
      {
        id: 'formula',
        heading: 'Formula',
        body: '`APY = (1 + APR ÷ n)^n − 1`\n\nHere *n* is the number of times you compound in a year: 365 for daily, 52 for weekly, 12 for monthly. Write the APR as a decimal, so 50% is 0.5.',
      },
      {
        id: 'limits',
        heading: 'Why real results differ',
        body: '- **The rate moves.** Farm and garden APRs change with every deposit, price move and reward change. The formula assumes a constant rate.\n- **Gas adds up.** PlantSwap gardens do not compound by themselves. Each harvest and new stake costs BNB, so compounding a small balance every day can cost more than it earns.\n- **The token price moves.** An APY paid in PLANT says nothing about the value of PLANT later.\n- **Deposit fees repeat.** In a garden with a 1% deposit fee, every new deposit pays the fee again. The PLANT Garden has none.',
      },
    ],
    faq: [
      {
        question: 'Is APY always higher than APR?',
        answer:
          'It is higher when you compound more than once a year at a positive rate. Compounding once a year gives the same number.',
      },
      {
        question: 'Does PlantSwap show APR or APY?',
        answer: 'Farm and garden cards show APR. The calculator icon on a card estimates the return with compounding.',
      },
    ],
    related: [
      '/documentation/how-to-stake-plant',
      '/tools/impermanent-loss-calculator',
      '/documentation/gardens-vs-farms',
    ],
  },
]
