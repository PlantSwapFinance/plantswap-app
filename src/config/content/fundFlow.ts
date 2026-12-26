import farms from '../constants/farms'
import { DEVELOPMENT_FUND_SPLIT } from '../constants/fundWallets'
import verticalGardens from '../constants/verticalGardens'
import snapshot from './snapshot.json'

/**
 * Where the Development Fund's money comes from and goes. The diagram (scripts/generateCharts.ts) and
 * the text on /developmentfund both read this file, so they cannot disagree. Figures come from the split,
 * the garden configs and the on-chain snapshot wherever one of them holds the number.
 */

const percent = (basisPoints: number) => `${basisPoints / 100}%`
const unique = (values: string[]) => [...new Set(values)]

const feeGardens = snapshot.allocations
  .filter(({ depositFeeBP }) => depositFeeBP > 0)
  .map(({ pid, depositFeeBP }) => ({ name: farms.find((farm) => farm.pid === pid)?.lpSymbol, depositFeeBP }))
  .filter(({ name }) => name)
const gardenFee = unique(feeGardens.map(({ depositFeeBP }) => percent(depositFeeBP))).join(' or ')
const gardenNames = new Intl.ListFormat('en-US').format(feeGardens.map(({ name }) => name))

const openVerticalGardens = verticalGardens.filter(({ isFinished }) => !isFinished)
const verticalFee = unique(openVerticalGardens.map(({ depositFee }) => percent(depositFee))).join(' or ')
const verticalRewards = unique(
  openVerticalGardens.map(({ rewardCut, rewardCutSplitDevelopmentFund }) =>
    percent((rewardCut * rewardCutSplitDevelopmentFund) / 100),
  ),
).join(' or ')

const saleShare = percent(snapshot.sale.fundShareBps)

interface FundSource {
  /** Box of the diagram: name, then what the fund gets in a few words */
  diagram: [string, string]
  /** Row of the table (Markdown): source, then what the fund gets */
  row: [string, string]
}

export const FUND_SOURCES: FundSource[] = [
  {
    // MasterGardener mints this on top of the rewards; the 10% is fixed in the contract.
    diagram: ['Farming rewards', '10% extra PLANT, newly created'],
    row: ['PLANT rewards of farms and gardens', 'Extra PLANT worth 10% of the rewards, created on top of them'],
  },
  {
    diagram: ['Garden deposit fees', `${gardenFee} in some gardens`],
    row: [`${gardenNames} [gardens](/gardens)`, `${gardenFee} of each deposit`],
  },
  {
    diagram: ['Vertical gardens', `${verticalFee} of deposits, ${verticalRewards} of rewards`],
    row: [
      '[Vertical gardens](/verticalgardens)',
      `${verticalFee} of each deposit and ${verticalRewards} of the rewards. As much again of the rewards goes straight to buying and burning PLANT`,
    ],
  },
  {
    diagram: ['Donations', 'the full amount'],
    row: ['[Donations](/foundation/donate)', 'The full amount'],
  },
  // Last: the diagram draws the PLANT the fund sends back to the sale next to it.
  {
    diagram: ['Fixed price sale', `${saleShare} of each payment`],
    row: [
      '[Fixed price sale](/foundation/buy)',
      `${saleShare} of each payment. The rest goes straight to burns and operating costs`,
    ],
  },
]

interface FundUse {
  diagram: [string, string]
  /** Row of the table: share, then what happens to it after the split */
  row: [string, string]
}

export const FUND_USES: FundUse[] = [
  {
    diagram: [`${percent(DEVELOPMENT_FUND_SPLIT.trees)} tree planting`, 'donated to non-profits'],
    row: [
      `${percent(DEVELOPMENT_FUND_SPLIT.trees)} tree planting`,
      'Goes to the tree planting wallet, is usually converted to USDC, and waits there until there is enough to donate',
    ],
  },
  {
    diagram: [`${percent(DEVELOPMENT_FUND_SPLIT.burn)} PLANT burns`, 'sent to the burn address'],
    row: [
      `${percent(DEVELOPMENT_FUND_SPLIT.burn)} PLANT burns`,
      'Goes to the burn wallet. PLANT is sent from there to the burn address; other tokens buy PLANT that is burned in the same transaction',
    ],
  },
  {
    diagram: [`${percent(DEVELOPMENT_FUND_SPLIT.treasury)} operating costs`, 'hosting, development'],
    row: [
      `${percent(DEVELOPMENT_FUND_SPLIT.treasury)} operating costs`,
      'Goes to the operating wallet, which pays for hosting, development and similar costs',
    ],
  },
]

/** What the diagram shows, for people who cannot see it. */
export const FUND_FLOW_ALT = `Diagram of the Development Fund. Money in: ${FUND_SOURCES.map(
  ({ diagram: [name, detail] }) => `${name} (${detail})`,
).join('; ')}. Money out: ${FUND_USES.map(({ diagram: [name, detail] }) => `${name} (${detail})`).join(
  '; ',
)}. PLANT that is not split yet can also be sent to the fixed price sale.`
