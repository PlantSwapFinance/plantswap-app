import masterchefABI from 'config/abi/masterchef.json'
import erc20 from 'config/abi/erc20.json'
import { getAddress, getMasterGardenerAddress } from 'utils/addressHelpers'
import { BIG_ONE, BIG_TEN, BIG_ZERO, toBigNumber } from 'utils/bigNumber'
import multicall from 'utils/multicall'
import { Farm, SerializedBigNumber } from '../types'

type PublicFarmData = {
  tokenAmountMc: SerializedBigNumber
  quoteTokenAmountMc: SerializedBigNumber
  tokenAmountTotal: SerializedBigNumber
  quoteTokenAmountTotal: SerializedBigNumber
  lpTotalInQuoteToken: SerializedBigNumber
  lpTotalSupply: SerializedBigNumber
  tokenPriceVsQuote: SerializedBigNumber
  poolWeight: SerializedBigNumber
  multiplier: string
}

type FarmAmounts = Omit<PublicFarmData, 'poolWeight' | 'multiplier'>

const DEFAULT_DECIMALS = 18

const toAmount = (balance: unknown, decimals: unknown) =>
  toBigNumber(balance).div(BIG_TEN.pow(toBigNumber(decimals ?? DEFAULT_DECIMALS).toNumber()))

/** The amounts of a farm that takes a single token, which is then its own quote token. */
export const getTokenOnlyAmounts = ([stakedBalance, decimals]: unknown[]): FarmAmounts => {
  const staked = toAmount(stakedBalance, decimals)

  return {
    tokenAmountMc: staked.times(100).toJSON(),
    quoteTokenAmountMc: staked.times(100).toJSON(),
    tokenAmountTotal: staked.toJSON(),
    quoteTokenAmountTotal: staked.toJSON(),
    // There is no LP token, so there is no supply of it.
    lpTotalSupply: BIG_ZERO.toJSON(),
    lpTotalInQuoteToken: staked.toJSON(),
    tokenPriceVsQuote: BIG_ONE.toJSON(),
  }
}

/** The amounts of a farm that takes the LP token of a pair. */
export const getLpAmounts = ([
  tokenBalanceLP,
  quoteTokenBalanceLP,
  lpTokenBalanceMC,
  lpTotalSupply,
  tokenDecimals,
  quoteTokenDecimals,
]: unknown[]): FarmAmounts => {
  const supply = toBigNumber(lpTotalSupply)
  // The part of the pair that is staked in the farm
  const lpTokenRatio = supply.gt(0) ? toBigNumber(lpTokenBalanceMC).div(supply) : BIG_ZERO
  const tokenAmountTotal = toAmount(tokenBalanceLP, tokenDecimals)
  const quoteTokenAmountTotal = toAmount(quoteTokenBalanceLP, quoteTokenDecimals)
  const quoteTokenAmountMc = quoteTokenAmountTotal.times(lpTokenRatio)

  return {
    tokenAmountMc: tokenAmountTotal.times(lpTokenRatio).toJSON(),
    quoteTokenAmountMc: quoteTokenAmountMc.toJSON(),
    tokenAmountTotal: tokenAmountTotal.toJSON(),
    quoteTokenAmountTotal: quoteTokenAmountTotal.toJSON(),
    lpTotalSupply: supply.toJSON(),
    lpTotalInQuoteToken: quoteTokenAmountMc.times(2).toJSON(),
    tokenPriceVsQuote: (tokenAmountTotal.gt(0) ? quoteTokenAmountTotal.div(tokenAmountTotal) : BIG_ZERO).toJSON(),
  }
}

const fetchAmounts = async ({ lpAddresses, token, quoteToken, isTokenOnly }: Farm): Promise<FarmAmounts> => {
  const lpAddress = getAddress(lpAddresses)
  const tokenAddress = getAddress(token.address)
  const stakedBalance = { address: lpAddress, name: 'balanceOf', params: [getMasterGardenerAddress()] }

  if (isTokenOnly) {
    return getTokenOnlyAmounts(await multicall(erc20, [stakedBalance, { address: tokenAddress, name: 'decimals' }]))
  }

  const quoteTokenAddress = getAddress(quoteToken.address)
  return getLpAmounts(
    await multicall(erc20, [
      { address: tokenAddress, name: 'balanceOf', params: [lpAddress] },
      { address: quoteTokenAddress, name: 'balanceOf', params: [lpAddress] },
      stakedBalance,
      { address: lpAddress, name: 'totalSupply' },
      { address: tokenAddress, name: 'decimals' },
      { address: quoteTokenAddress, name: 'decimals' },
    ]),
  )
}

/** The share of the rewards that goes to a farm. The pairs only used for prices have no pid, and no rewards. */
const fetchPoolWeight = async (pid: number | null) => {
  if (!pid && pid !== 0) return { allocPoint: BIG_ZERO, poolWeight: BIG_ZERO }

  const [info, totalAllocPoint] = await multicall(masterchefABI, [
    { address: getMasterGardenerAddress(), name: 'poolInfo', params: [pid] },
    { address: getMasterGardenerAddress(), name: 'totalAllocPoint' },
  ])
  const allocPoint = toBigNumber(info.allocPoint ?? info[1])
  return { allocPoint, poolWeight: allocPoint.div(toBigNumber(totalAllocPoint)) }
}

const fetchPublicFarmData = async (farm: Farm): Promise<PublicFarmData> => {
  const amounts = await fetchAmounts(farm)
  const { allocPoint, poolWeight } = await fetchPoolWeight(farm.pid)

  return {
    ...amounts,
    poolWeight: poolWeight.toJSON(),
    multiplier: `${allocPoint.div(100).toString()}X`,
  }
}

export default fetchPublicFarmData
