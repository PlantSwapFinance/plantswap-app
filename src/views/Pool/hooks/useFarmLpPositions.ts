import { useEffect, useMemo, useState } from 'react'
import BigNumber from 'bignumber.js'
import { Pair, Token } from '@pancakeswap/sdk'
import erc20ABI from 'config/abi/erc20.json'
import masterchefABI from 'config/abi/masterchef.json'
import { farmsConfig } from 'config/constants'
import { FarmConfig, Token as ConfigToken } from 'config/constants/types'
import { getAddress, getMasterGardenerAddress } from 'utils/addressHelpers'
import isArchivedPid from 'utils/farmHelpers'
import multicall from 'utils/multicall'
import useRefresh from 'hooks/useRefresh'
import useActiveWeb3React from 'hooks/useActiveWeb3React'

export interface FarmLpPosition {
  farm: FarmConfig
  lpAddress: string
  /** LP tokens held in the wallet, in wei. */
  walletBalance: BigNumber
  /** LP tokens staked in the farm, in wei. */
  stakedBalance: BigNumber
  /** The farm still gets PLANT rewards (allocPoint above 0). */
  isLive: boolean
  /** The pair is the one the swap SDK computes, so this app can add or remove its liquidity. */
  isSupportedPair: boolean
}

/** Every farm whose staking token is an LP pair: live, finished and archived. */
export const liquidityFarms = farmsConfig.filter((farm) => !farm.isTokenOnly && !farm.isOnlyForBackground)

const toSdkToken = (chainId: number, token: ConfigToken): Token =>
  new Token(chainId, getAddress(token.address) as `0x${string}`, token.decimals ?? 18, token.symbol)

/** The two tokens of a farm's LP pair, sorted as the SDK sorts them. */
export const getFarmPairTokens = (chainId: number, farm: FarmConfig): [Token, Token] => {
  const tokenA = toSdkToken(chainId, farm.token)
  const tokenB = toSdkToken(chainId, farm.quoteToken)
  return tokenA.sortsBefore(tokenB) ? [tokenA, tokenB] : [tokenB, tokenA]
}

/**
 * True when the farm's LP address is the pair the swap SDK computes for its tokens.
 * Farms on an older factory (the V1 LPs) are not, and cannot be removed from this app.
 */
export const isSupportedFarmPair = (chainId: number, farm: FarmConfig): boolean => {
  const lpAddress = getAddress(farm.lpAddresses)
  if (!lpAddress) return false
  try {
    const [tokenA, tokenB] = getFarmPairTokens(chainId, farm)
    return Pair.getAddress(tokenA, tokenB).toLowerCase() === lpAddress.toLowerCase()
  } catch {
    return false
  }
}

/** Token pairs of the LP farms the swap SDK supports, to add to the tracked pairs. */
export const useFarmTokenPairs = (): [Token, Token][] => {
  const { chainId } = useActiveWeb3React()
  return useMemo(
    () =>
      chainId
        ? liquidityFarms
            .filter((farm) => isSupportedFarmPair(chainId, farm))
            .map((farm) => getFarmPairTokens(chainId, farm))
        : [],
    [chainId],
  )
}

/**
 * For every LP farm, live or finished, reads the connected wallet's LP balance,
 * the LP it has staked in the farm, and whether the farm still gets rewards.
 * Returns only the farms where the wallet holds or stakes some LP.
 */
const useFarmLpPositions = (): { positions: FarmLpPosition[]; isLoading: boolean } => {
  const { account, chainId } = useActiveWeb3React()
  const { slowRefresh } = useRefresh()
  const [positions, setPositions] = useState<FarmLpPosition[]>([])
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (!account || !chainId) {
      setPositions([])
      return undefined
    }
    let cancelled = false
    const masterGardenerAddress = getMasterGardenerAddress()
    const farms = liquidityFarms.filter((farm) => getAddress(farm.lpAddresses))

    const fetchPositions = async () => {
      setIsLoading(true)
      try {
        const [walletBalances, userInfos, poolInfos] = await Promise.all([
          multicall(
            erc20ABI,
            farms.map((farm) => ({ address: getAddress(farm.lpAddresses), name: 'balanceOf', params: [account] })),
          ),
          multicall(
            masterchefABI,
            farms.map((farm) => ({ address: masterGardenerAddress, name: 'userInfo', params: [farm.pid, account] })),
          ),
          multicall(
            masterchefABI,
            farms.map((farm) => ({ address: masterGardenerAddress, name: 'poolInfo', params: [farm.pid] })),
          ),
        ])
        if (cancelled) return

        const nextPositions = farms
          .map((farm, index) => ({
            farm,
            lpAddress: getAddress(farm.lpAddresses),
            walletBalance: new BigNumber(walletBalances[index].toString()),
            stakedBalance: new BigNumber(userInfos[index][0].toString()),
            isLive: !isArchivedPid(farm.pid) && new BigNumber(poolInfos[index].allocPoint.toString()).gt(0),
            isSupportedPair: isSupportedFarmPair(chainId, farm),
          }))
          .filter(({ walletBalance, stakedBalance }) => walletBalance.gt(0) || stakedBalance.gt(0))
        setPositions(nextPositions)
      } catch (error) {
        console.error('Unable to fetch farm LP positions', error)
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    fetchPositions()
    return () => {
      cancelled = true
    }
  }, [account, chainId, slowRefresh])

  return { positions, isLoading }
}

export default useFarmLpPositions
