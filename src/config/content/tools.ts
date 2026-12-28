import { aprToApy, getFarmingOutcome, getImpermanentLoss, getMaxTrade, getSwapOutcome } from '../../utils/calculators'
import { formatNumber, table } from './facts'
import type { PageContent } from './types'

const PRICE_RATIOS = [1.25, 1.5, 2, 3, 4, 5, 10]
const APRS = [5, 10, 20, 50, 100, 200]
const TRADE_SHARES = [0.1, 0.5, 1, 2, 5, 10, 20]
const IMPACT_LIMITS = [1, 5, 10, 15]
const FARM_APRS = [20, 50, 100]
const FARM_PRICE_CHANGES = [25, 50, 100, 200]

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
        image: {
          src: '/images/charts/impermanent-loss-curve.svg',
          alt: 'Line chart of impermanent loss by price ratio. The loss is 0% when the ratio is 1, 5.7% at 2 and at 0.5, 20% at 4 and 25.5% at 5.',
          caption: 'Impermanent loss in a 50/50 pool, by the price of one token against the other',
          width: 800,
          height: 440,
        },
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
      'https://docs.plantswap.finance/guides/how-to-add-liquidity',
      '/tools/yield-farming-calculator',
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
      'https://docs.plantswap.finance/guides/how-to-stake-plant',
      '/tools/yield-farming-calculator',
      'https://docs.plantswap.finance/guides/gardens-vs-farms',
    ],
  },
  {
    path: '/tools/price-impact-calculator',
    tool: 'price-impact',
    intro:
      'Price impact is how much your own trade worsens the price you get. In a constant product pool it depends only on the size of the trade next to the pool: a trade worth 1% of the whole pool has a price impact of about 2%. Enter a trade and the liquidity of the pool to see yours.',
    sections: [
      {
        id: 'table',
        heading: 'Price impact by trade size',
        image: {
          src: '/images/charts/price-impact-curve.svg',
          alt: 'Line chart of price impact by trade size. A trade of 1% of the pool has an impact of 2%, 5% of the pool 9.1%, 10% of the pool 16.6% and 20% of the pool 28.5%.',
          caption: 'Price impact in a constant product pool, by trade size as a share of all liquidity',
          width: 800,
          height: 440,
        },
        body: `${table(
          ['Trade, as a share of the pool', 'Example: pool of $100,000', 'Price impact'],
          TRADE_SHARES.map((share) => [
            `${share}%`,
            `$${formatNumber(share * 1000)}`,
            percent(getSwapOutcome(share * 1000, 100000, 0).priceImpact * 100, 2),
          ]),
        )}

The pool value here counts both tokens, which is how most sites show liquidity. The figures use the 0.25% fee of PancakeSwap V2, and the fee itself is not part of the price impact.`,
      },
      {
        id: 'limits',
        heading: 'Largest trade for a given price impact',
        body: `${table(
          ['Price impact you accept', 'Largest trade, as a share of the pool'],
          IMPACT_LIMITS.map((limit) => [`${limit}%`, percent(getMaxTrade(100, limit / 100), 2)]),
        )}

On [PlantSwap Swap](/swap), a price impact of 10% asks for an extra confirmation, and over 15% blocks the swap outside expert mode.`,
      },
      {
        id: 'formula',
        heading: 'Formula',
        body: '`price impact = a ÷ (R + a)`\n\nHere *a* is the amount you sell after the 0.25% fee, and *R* is how much of that same token the pool holds, which is half of the pool’s value. It follows from the rule *x × y = k* and applies to constant product pools such as PancakeSwap V2. Stable pools and concentrated liquidity (V3) behave differently.',
      },
      {
        id: 'example',
        heading: 'Worked example',
        body: 'You sell $1,000 of a token into a pool with $100,000 of liquidity, so $50,000 on each side.\n\n- The fee takes 0.25%, which leaves $997.50.\n- The price impact is 997.50 ÷ (50,000 + 997.50) = 1.96%.\n- You receive about $977.99.\n- With a slippage tolerance of 0.5%, the trade reverts if it would return less than about $973.12.',
      },
      {
        id: 'reduce',
        heading: 'How to lower the price impact',
        body: '- **Trade less at a time.** Two trades of half the size only help if others trade back in between. In a pool nobody else touches, splitting changes almost nothing.\n- **Use a larger pool.** A route through a token with more liquidity can beat a direct pair, even with two fees.\n- **Do not raise the slippage tolerance.** It changes when the trade reverts, not the price you get.',
      },
    ],
    faq: [
      {
        question: 'What is the difference between price impact and slippage?',
        answer:
          'Price impact is caused by your own trade and is known before you confirm. Slippage is caused by other trades that land between your quote and your transaction. The slippage tolerance is the limit you set for it.',
      },
      {
        question: 'What is a good price impact?',
        answer:
          'Under 1% is small for most trades. From about 5%, you lose more to price impact than to every other cost of the swap together, so check for a larger pool or a smaller amount.',
      },
      {
        question: 'Where do I find the liquidity of a pool?',
        answer:
          'Open the pair on BscScan and read its token balances, or look it up on a market data site. For PLANT, see [how to buy PLANT](https://docs.plantswap.finance/guides/how-to-buy-plant#price-impact).',
      },
    ],
    related: [
      'https://docs.plantswap.finance/guides/how-to-swap-tokens',
      'https://docs.plantswap.finance/guides/how-to-buy-plant',
      '/tools/impermanent-loss-calculator',
    ],
  },
  {
    path: '/tools/yield-farming-calculator',
    tool: 'yield-farming',
    intro:
      'Farming beats holding when rewards and fees add up to more than impermanent loss. Enter your deposit, the APR and how far each token’s price moves to compare the two. At a 50% APR, it takes about 63 days of rewards to make up for one token doubling against the other.',
    sections: [
      {
        id: 'break-even',
        heading: 'Days to make up for impermanent loss',
        body: `${table(
          ['One token rises by', ...FARM_APRS.map((apr) => `At ${apr}% APR`)],
          FARM_PRICE_CHANGES.map((change) => [
            `${change}%`,
            ...FARM_APRS.map(
              (apr) => `${formatNumber(Math.ceil(getFarmingOutcome(1000, apr, 0, change, 0).breakEvenDays))} days`,
            ),
          ]),
        )}

The other token does not move in these examples. The size of the deposit makes no difference to the number of days.`,
      },
      {
        id: 'example',
        heading: 'Worked example',
        body: 'You deposit $1,000 in a farm with a 40% APR for 90 days. Token A rises by 50% and token B does not move.\n\n- Holding both tokens would be worth $1,250.\n- The pool position is worth $1,224.74, which is $25.26 less.\n- Rewards for 90 days are $1,000 × 40% × 90 ÷ 365 = $98.63.\n- You end with $1,323.38, or $73.38 more than holding.',
      },
      {
        id: 'method',
        heading: 'What the calculator assumes',
        body: '- **The APR stays the same.** Real rates change with every deposit and price move. Use a lower rate than the one you see today to be careful.\n- **Rewards are not staked again.** For that effect, use the [APR to APY calculator](/tools/apr-to-apy-calculator).\n- **Rewards keep their value.** The APR is applied to the deposit in dollars. If you are paid in a token that falls, you earn less than shown.\n- **The pool is 50/50**, like every PancakeSwap V2 pair.\n- **Gas is left out.** On BNB Smart Chain it is [usually small](/documentation/gas-fees).',
      },
      {
        id: 'plantswap',
        heading: 'Use it for a PlantSwap farm',
        body: 'Take the APR from the card on [Farms](/farms). In the PLANT-BNB farm, token A is PLANT and token B is BNB. Rewards are paid in PLANT too, so a fall in PLANT hurts twice: the position holds more PLANT, and the rewards are worth less. Try a negative price change for token A before you deposit.',
      },
    ],
    faq: [
      {
        question: 'Is yield farming better than holding?',
        answer:
          'Only when the rewards are larger than the impermanent loss. The larger the price gap between the two tokens, the more rewards it takes. If both prices move together, any reward is a gain over holding.',
      },
      {
        question: 'Can I lose money in a farm with a high APR?',
        answer:
          'Yes. If both tokens fall, the position falls with them, whatever the APR. A high APR is often paid in a token whose supply is growing, which pushes its price down.',
      },
    ],
    related: [
      'https://docs.plantswap.finance/guides/how-to-farm-plant',
      '/tools/impermanent-loss-calculator',
      'https://docs.plantswap.finance/guides/defi-risks',
    ],
  },
]
