import contracts from '../constants/contracts'
import donations from '../constants/donations'
import farms from '../constants/farms'
import verticalGardens from '../constants/verticalGardens'
import { BURN_ADDRESS } from '../constants/fundWallets'
import { getSwapOutcome } from '../../utils/calculators'
import snapshot from './snapshot.json'

export { snapshot }

export const PLANT_ADDRESS = contracts.plant[56]

export const table = (head: string[], rows: string[][]): string =>
  [head, head.map(() => '---'), ...rows].map((row) => `| ${row.join(' | ')} |`).join('\n')

export const bscScan = (address: string, kind: 'address' | 'token' = 'address') =>
  `https://bscscan.com/${kind}/${address}`

export const addressLink = (address: string, kind: 'address' | 'token' = 'address') =>
  `[${address}](${bscScan(address, kind)})`

export const formatNumber = (value: number, maximumFractionDigits = 0) =>
  value.toLocaleString('en-US', { maximumFractionDigits })

const formatPercent = (fraction: number) => `${formatNumber(fraction * 100, 1)}%`

export const formatDate = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  })

export const SNAPSHOT_DATE = formatDate(snapshot.date)

const allocation = (pid: number) =>
  snapshot.allocations.find((entry) => entry.pid === pid) ?? { pid, allocPoint: 0, depositFeeBP: 0 }

/** Share of the PLANT emission a MasterGardener pool gets, e.g. "62.2%". */
export const rewardShare = (pid: number) => formatPercent(allocation(pid).allocPoint / snapshot.totalAllocPoint)

const depositFee = (pid: number) => {
  const fee = allocation(pid).depositFeeBP
  return fee > 0 ? `${fee / 100}%` : 'None'
}

export const PLANT_PER_DAY = Math.round((snapshot.plantPerBlock * 86400) / snapshot.blockTimeSeconds)

/** PLANT the MasterGardener mints to the Development Fund on top of the rewards: `plantReward.div(10)` in its source. */
export const FUND_MINT_RATE = 0.1

export const PID = { plantGarden: 0, plantBnbFarm: 4, cakeVerticalGarden: 18, burnPool: 27, collectiblesFarm: 31 }

const earns = (pid: number) => allocation(pid).allocPoint > 0

// The app keeps two pairs only to read prices, and the V1 pairs only so old deposits can be withdrawn.
const V1_PIDS = [1, 3]
const currentFarms = farms.filter(({ pid, isOnlyForBackground }) => !isOnlyForBackground && !V1_PIDS.includes(pid))

export const FARMS_TABLE = table(
  ['Farm', 'Earns PLANT', 'Share of rewards', 'Deposit fee', 'LP token'],
  currentFarms
    .filter(({ isTokenOnly }) => !isTokenOnly)
    .map(({ pid, lpSymbol, lpAddresses }) => [
      lpSymbol,
      earns(pid) ? 'Yes' : 'No, rewards are off',
      rewardShare(pid),
      depositFee(pid),
      addressLink(lpAddresses[56]),
    ]),
)

export const GARDENS_TABLE = table(
  ['Garden', 'Earns PLANT', 'Share of rewards', 'Deposit fee'],
  currentFarms
    .filter(({ isTokenOnly }) => isTokenOnly)
    .map(({ pid, lpSymbol }) => [
      lpSymbol,
      earns(pid) ? 'Yes' : 'No, rewards are off',
      rewardShare(pid),
      depositFee(pid),
    ]),
)

export const VERTICAL_GARDENS_TABLE = table(
  ['Vertical garden', 'Status', 'Deposit fee', 'Cut of rewards', 'Contract'],
  verticalGardens.map((garden) => [
    `${garden.stakingToken.symbol} for ${garden.stakingRewardToken.symbol} + PLANT`,
    garden.isFinished ? 'Finished' : 'Open',
    `${garden.depositFee / 100}%`,
    `${garden.rewardCut / 100}%`,
    addressLink(garden.verticalGardenContractAddress[56]),
  ]),
)

const ALLOCATION_LABELS: Record<number, string> = {
  0: 'PLANT Garden',
  4: 'PLANT-BNB farm',
  7: 'BUSD Garden',
  8: 'GARDEN token pool (not listed in the app)',
  9: 'USDC Garden',
  10: 'CAKE Garden',
  18: 'CAKE Vertical Garden',
  24: 'EGGP Vertical Garden (finished in the app)',
  27: 'Pool reserved for burning PLANT',
  30: 'Earlier Collectibles Farm (not listed in the app)',
  31: 'Collectibles Farm',
}

export const ALLOCATIONS_TABLE = table(
  ['Where PLANT rewards go', 'Allocation points', 'Share'],
  [...snapshot.allocations]
    .filter(({ allocPoint }) => allocPoint > 0)
    .sort((a, b) => b.allocPoint - a.allocPoint)
    .map(({ pid, allocPoint }) => [
      ALLOCATION_LABELS[pid] ?? `MasterGardener pool ${pid}`,
      formatNumber(allocPoint),
      rewardShare(pid),
    ]),
)

export const PROPOSALS_TABLE = table(
  ['Proposal', 'Closed', 'Votes', 'Result'],
  snapshot.proposals.map(({ id, title, ended, votes, result }) => [
    `[${title}](https://snapshot.box/#/s:plantswap.eth/proposal/${id})`,
    formatDate(ended),
    String(votes),
    result,
  ]),
)

export const SUPPLY = {
  total: formatNumber(snapshot.totalSupply),
  burned: formatNumber(snapshot.burned),
  outsideBurnAddress: formatNumber(snapshot.totalSupply - snapshot.burned),
  burnAddress: BURN_ADDRESS,
}

/** Price impact of buying PLANT with BNB in the PLANT-BNB pool, on the snapshot date. */
export const PLANT_IMPACT_TABLE = table(
  ['You pay', 'Price impact', 'PLANT received, about'],
  [0.01, 0.05, 0.1, 0.25].map((amount) => {
    const { plant, bnb } = snapshot.plantBnbPool
    const { priceImpact, received } = getSwapOutcome(amount, bnb * 2, 0)
    return [`${amount} BNB`, formatPercent(priceImpact), formatNumber((received * plant) / bnb)]
  }),
)

const { gasPriceGwei, gasUsed } = snapshot.gas

/** Network fee of an amount of gas at the snapshot gas price, e.g. "0.0000074 BNB". */
export const gasInBnb = (gas: number) =>
  `${((gas * gasPriceGwei) / 1e9).toLocaleString('en-US', { maximumSignificantDigits: 2 })} BNB`

const GAS_ACTIONS: [string, number][] = [
  ['Approve a token (**Enable**), or revoke an approval', gasUsed.approve],
  ['Swap BNB for PLANT', gasUsed.swapFromBnb],
  ['Swap PLANT for BNB', gasUsed.swapToBnb],
  ['Add PLANT-BNB liquidity', gasUsed.addLiquidity],
  ['Stake PLANT in the Garden', gasUsed.stakePlant],
  ['Stake PLANT-BNB LP tokens', gasUsed.stakeLp],
  ['Unstake PLANT and collect the rewards', gasUsed.unstakePlant],
]

export const GAS_TABLE = table(
  ['Action', 'Gas', 'Fee'],
  GAS_ACTIONS.map(([action, gas]) => [action, formatNumber(gas), gasInBnb(gas)]),
)

/** From BNB to a staked PLANT-BNB position: swap, two approvals, add liquidity, stake. */
export const FARMING_GAS = gasUsed.swapFromBnb + gasUsed.approve * 2 + gasUsed.addLiquidity + gasUsed.stakeLp

/** MasterGardener pool numbers of the farms and gardens, including the V1 farms. */
export const POOL_IDS_TABLE = table(
  ['Pool ID', 'Farm or garden', 'Staked token', 'Earns PLANT'],
  farms
    .filter(({ isOnlyForBackground }) => !isOnlyForBackground)
    .sort((a, b) => a.pid - b.pid)
    .map(({ pid, lpSymbol, isTokenOnly, lpAddresses, token }) => [
      String(pid),
      `${isTokenOnly ? `${lpSymbol} Garden` : lpSymbol}${V1_PIDS.includes(pid) ? ' (PancakeSwap V1)' : ''}`,
      addressLink(isTokenOnly ? token.address[56] : lpAddresses[56]),
      earns(pid) ? 'Yes' : 'No',
    ]),
)

export const DONATED = formatNumber(donations.reduce((total, { amountUsd }) => total + amountUsd, 0))
