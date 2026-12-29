import BigNumber from 'bignumber.js'
import { Farm, VerticalGarden } from 'state/types'
import { getBalanceAmount, getBalanceNumber, getFullDisplayBalance } from 'utils/formatBalance'

/**
 * Turns the wallet's stakes, as the Farms, Gardens and Vertical Gardens pages
 * hold them, into a plot of land. Nothing here touches the DOM or three.js.
 */

export type LandKind = 'farm' | 'garden' | 'verticalGarden'

export interface LandAmount {
  /** In whole tokens. */
  amount: number
  /** As the page of the position writes it. */
  text: string
  symbol: string
}

/** One stake of the wallet. */
export interface LandPosition {
  /** Unique across the three kinds. */
  id: string
  kind: LandKind
  /** The farm's pid, or the vertical garden's id. */
  sourceId: number
  name: string
  /** The page that manages it. */
  href: string
  stake: LandAmount
  /** Undefined while the price is not known. */
  stakeUsd?: number
  rewards: LandAmount[]
  canHarvest: boolean
}

/** What the scene draws for one position. */
export interface LandCrop {
  id: string
  kind: LandKind
  /** 0 to 1, by the log of the stake. */
  size: number
  /** 0: no fruit. Up to 1: a full load of ripe fruit. */
  ripeness: number
}

export interface LandScene {
  /** Whose land it is. Everything grows anew when it changes. */
  owner: string
  /** Growth of the plant in the middle: 0 is a seed, 1 the plant of the logo. The protocol's goes on to a small tree. */
  growth: number
  crops: LandCrop[]
}

/** Where `value` is between two bounds on a log scale, from 0 to 1. */
const logShare = (value: number, from: number, to: number): number => {
  if (!(value > from)) return 0
  return Math.min(Math.log(value / from) / Math.log(to / from), 1)
}

const mix = (from: number, to: number, share: number) => from + (to - from) * share

/** A stake of this many USD or less gets the smallest crop. */
const SMALL_STAKE_USD = 1
/** From this many USD on, a crop is as large as they get. */
const LARGE_STAKE_USD = 10000
const SMALLEST_CROP = 0.45

/** A stake is always visible, also when its price is not known. */
export const getCropSize = (stakeUsd: number | undefined): number =>
  mix(SMALLEST_CROP, 1, logShare(stakeUsd ?? 0, SMALL_STAKE_USD, LARGE_STAKE_USD))

/** Total stake, in USD, at which the plant of the hero is fully grown. */
const FULL_GROWTH_USD = 25000
const SMALLEST_GROWTH = 0.35

export const getGrowth = (positions: LandPosition[]): number => {
  if (positions.length === 0) return 0
  return mix(SMALLEST_GROWTH, 1, logShare(getTotalUsd(positions), SMALL_STAKE_USD, FULL_GROWTH_USD))
}

export const getTotalUsd = (positions: LandPosition[]): number =>
  positions.reduce((sum, { stakeUsd }) => sum + (stakeUsd ?? 0), 0)

/** Pending rewards, in tokens, that show the first green fruit and the last ripe one. */
const FIRST_FRUIT = 0.001
const ALL_RIPE = 5
const SMALLEST_RIPENESS = 0.1

export const getRipeness = (rewards: LandAmount[]): number => {
  const largest = Math.max(0, ...rewards.map(({ amount }) => amount))
  return largest > 0 ? mix(SMALLEST_RIPENESS, 1, logShare(largest, FIRST_FRUIT, ALL_RIPE)) : 0
}

/** The staked amount as the cards and tables of farms and gardens show it. */
const formatFarmStake = (balance: BigNumber): string => {
  const amount = getBalanceAmount(balance)
  if (amount.gt(0) && amount.lt(0.0000001)) return amount.toFixed(10, BigNumber.ROUND_DOWN)
  if (amount.gt(0) && amount.lt(0.0001)) return getFullDisplayBalance(balance)
  return amount.toFixed(3, BigNumber.ROUND_DOWN)
}

/** Amounts as the vertical gardens table shows them. */
const formatGardenAmount = (amount: number): string =>
  amount.toLocaleString('en-US', { minimumFractionDigits: 5, maximumFractionDigits: 5 })

const toUsd = (value: BigNumber): number | undefined => (value.isFinite() && value.gt(0) ? value.toNumber() : undefined)

/** Undefined until the farm's public data has been fetched. */
const getFarmStakeUsd = (farm: Farm, staked: BigNumber, cakePrice: BigNumber): number | undefined => {
  const amount = getBalanceAmount(staked)
  // The farms store has a wrong price for CAKE as a quote token. The pages use `cakePrice` for it too.
  const quotePrice = farm.quoteToken.symbol === 'CAKE' ? cakePrice : new BigNumber(farm.quoteToken.busdPrice ?? 0)
  // The quote token of a garden is the staked token itself.
  if (farm.isTokenOnly) return toUsd(amount.times(quotePrice))
  // What the pair holds of its quote token, twice: both halves of a pair are worth the same.
  const supply = getBalanceAmount(farm.lpTotalSupply)
  if (supply.isZero()) return undefined
  const pairUsd = quotePrice.times(farm.quoteTokenAmountTotal ?? 0).times(2)
  return toUsd(pairUsd.div(supply).times(amount))
}

const toFarmPosition = (farm: Farm, cakePrice: BigNumber): LandPosition => {
  const staked = new BigNumber(farm.userData?.stakedBalance ?? 0)
  const earned = getBalanceAmount(farm.userData?.earnings)
  const page = farm.isTokenOnly ? '/gardens' : '/farms'
  return {
    id: `farm-${farm.pid}`,
    kind: farm.isTokenOnly ? 'garden' : 'farm',
    sourceId: farm.pid,
    name: farm.lpSymbol,
    href: farm.multiplier === '0X' ? `${page}/history` : page,
    stake: {
      amount: getBalanceNumber(staked),
      text: formatFarmStake(staked),
      symbol: farm.isTokenOnly ? farm.token.symbol : 'LP',
    },
    stakeUsd: getFarmStakeUsd(farm, staked, cakePrice),
    rewards: [{ amount: earned.toNumber(), text: earned.toFixed(3, BigNumber.ROUND_DOWN), symbol: 'PLANT' }],
    canHarvest: earned.gt(0),
  }
}

const toGardenAmount = (balance: BigNumber | string | undefined, decimals: number, symbol: string): LandAmount => {
  const amount = getBalanceNumber(balance, decimals)
  return { amount, text: formatGardenAmount(amount), symbol }
}

const toVerticalGardenPosition = (garden: VerticalGarden, cakePrice: BigNumber): LandPosition => {
  const { stakingToken, stakingRewardToken, verticalEarningToken, userData } = garden
  const stake = toGardenAmount(userData?.stakedBalance, stakingToken.decimals, stakingToken.symbol)
  const reward = toGardenAmount(userData?.estimateReward, stakingRewardToken.decimals, stakingRewardToken.symbol)
  const rewards = [reward]
  if ((garden.verticalGardenMasterGardenerAllocPt ?? 0) > 0) {
    rewards.push(
      toGardenAmount(userData?.estimatePlantReward, verticalEarningToken.decimals, verticalEarningToken.symbol),
    )
  }
  const price = stakingToken.symbol === 'CAKE' ? cakePrice : new BigNumber(garden.stakingTokenPrice ?? 0)
  return {
    id: `verticalGarden-${garden.vgId}`,
    kind: 'verticalGarden',
    sourceId: garden.vgId,
    name: stakingToken.symbol,
    href: garden.isFinished ? '/verticalGardens/history' : '/verticalGardens',
    stake,
    stakeUsd: toUsd(price.times(stake.amount)),
    rewards,
    // The page's button looks at the reward token alone, whatever PLANT is waiting.
    canHarvest: reward.amount > 0 && !garden.emergencyWithdrawOnly,
  }
}

const isStaked = (balance: BigNumber | string | undefined): boolean => new BigNumber(balance ?? 0).gt(0)

export const getFarmPositions = (farms: Farm[], cakePrice: BigNumber): LandPosition[] =>
  farms.filter(({ userData }) => isStaked(userData?.stakedBalance)).map((farm) => toFarmPosition(farm, cakePrice))

export const getVerticalGardenPositions = (gardens: VerticalGarden[], cakePrice: BigNumber): LandPosition[] =>
  gardens
    .filter(({ userData }) => isStaked(userData?.stakedBalance))
    .map((garden) => toVerticalGardenPosition(garden, cakePrice))

export const toLandScene = (owner: string, positions: LandPosition[]): LandScene => ({
  owner,
  growth: getGrowth(positions),
  crops: positions.map(({ id, kind, stakeUsd, rewards }) => ({
    id,
    kind,
    size: getCropSize(stakeUsd),
    ripeness: getRipeness(rewards),
  })),
})

/** Nothing but a seed: while the wallet is being read, and when it has no stake. */
export const toSeedScene = (owner: string): LandScene => ({ owner, growth: 0, crops: [] })

/** What a visitor without a wallet sees, once `growth` is the protocol's. DemoLabel describes it in words: keep the two in step. */
export const DEMO_SCENE: LandScene = {
  owner: 'example',
  growth: 1,
  crops: [
    { id: 'example-farm-1', kind: 'farm', size: 0.95, ripeness: 1 },
    { id: 'example-garden-1', kind: 'garden', size: 0.8, ripeness: 0.7 },
    { id: 'example-farm-2', kind: 'farm', size: 0.6, ripeness: 0 },
    { id: 'example-verticalGarden', kind: 'verticalGarden', size: 0.85, ripeness: 0.9 },
    { id: 'example-garden-2', kind: 'garden', size: 0.55, ripeness: 0.25 },
  ],
}
