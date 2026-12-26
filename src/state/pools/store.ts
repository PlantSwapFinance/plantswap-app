import { create } from 'zustand'
import { devtools } from 'zustand/middleware'
import BigNumber from 'bignumber.js'
import poolsConfig from 'config/constants/pools'
import { BIG_ZERO } from 'utils/bigNumber'
import { PoolsState, Pool } from 'state/types'
import { getPoolApr } from 'utils/apr'
import { getAddress } from 'utils/addressHelpers'
import { getBlocksPerYear } from 'utils/blockTime'
import { getBalanceNumber } from 'utils/formatBalance'
import { useBlockStore } from '../block/store'
import {
  fetchPoolsBlockLimits,
  fetchPoolsTotalStaking,
  fetchPoolsStakingLimits as fetchStakingLimits,
} from './fetchPools'
import {
  fetchPoolsAllowance,
  fetchUserBalances,
  fetchUserStakeBalances,
  fetchUserPendingRewards,
} from './fetchPoolsUser'

export const initialState: PoolsState = {
  data: [...poolsConfig],
  userDataLoaded: false,
}

export const usePoolsStore = create<PoolsState>()(devtools(() => initialState, { name: 'pools' }))

type PoolPublicData = Pick<Pool, 'sousId' | 'startBlock' | 'endBlock' | 'totalStaked' | 'isFinished' | 'apr'>

export const setPoolsPublicData = (payload: PoolPublicData[]): void => {
  usePoolsStore.setState(
    (state) => ({
      data: state.data.map((pool) => {
        const livePoolData = payload.find((entry) => entry.sousId === pool.sousId)
        return livePoolData ? { ...pool, ...livePoolData } : pool
      }),
    }),
    false,
    'pools/setPoolsPublicData',
  )
}

export const setPoolsUserData = (payload: any[], account: string): void => {
  usePoolsStore.setState(
    (state) => ({
      data: state.data.map((pool) => {
        const userPoolData = payload.find((entry) => entry.sousId === pool.sousId)
        return userPoolData ? { ...pool, userData: userPoolData } : pool
      }),
      userDataLoaded: true,
      userDataAccount: account,
    }),
    false,
    'pools/setPoolsUserData',
  )
}

export const updatePoolsUserData = (payload: {
  sousId: number
  field: string
  value: unknown
  account: string
}): void => {
  usePoolsStore.setState(
    (state) => {
      const { field, value, sousId, account } = payload
      // The wallet changed meanwhile: the value is not the one of the wallet on screen.
      if (state.userDataAccount !== account) return state
      const index = state.data.findIndex((p) => p.sousId === sousId)
      if (index < 0) return state
      const updated = [...state.data]
      updated[index] = {
        ...updated[index],
        userData: { ...updated[index].userData, [field]: value },
      }
      return { data: updated }
    },
    false,
    'pools/updatePoolsUserData',
  )
}

// Async thunks (Zustand-flavoured replacements for the legacy Redux thunks).

export const fetchPoolsPublicData = async (currentBlock: number): Promise<void> => {
  const [blockLimits, totalStakings] = await Promise.all([fetchPoolsBlockLimits(), fetchPoolsTotalStaking()])

  const blocksPerYear = getBlocksPerYear(useBlockStore.getState().secondsPerBlock)

  const liveData = poolsConfig.map((poolConfig) => {
    const blockLimit = blockLimits.find((entry) => entry.sousId === poolConfig.sousId)
    const totalStaking = totalStakings.find((entry) => entry.sousId === poolConfig.sousId)
    const isPoolEndBlockExceeded = currentBlock > 0 && blockLimit ? currentBlock > blockLimit.endBlock : false
    const isPoolFinished = poolConfig.isFinished || isPoolEndBlockExceeded

    const stakingTokenAddress = getAddress(poolConfig.stakingToken.address)
    const stakingTokenPrice = stakingTokenAddress ? new BigNumber(1) : BIG_ZERO // placeholder; full impl uses price lookup
    const totalStaked = totalStaking ? new BigNumber(totalStaking.totalStaked) : BIG_ZERO
    const apr =
      !isPoolFinished && stakingTokenPrice.gt(0) && totalStaked.gt(0)
        ? getPoolApr(
            stakingTokenPrice.toNumber(),
            1, // placeholder, like stakingTokenPrice
            getBalanceNumber(totalStaked, poolConfig.stakingToken.decimals),
            Number(poolConfig.tokenPerBlock),
            blocksPerYear,
          )
        : 0
    return {
      ...blockLimit,
      // Left out when it could not be read, so that the last known amount stays.
      ...(totalStaking && { totalStaked }),
      sousId: poolConfig.sousId,
      isFinished: isPoolFinished,
      apr,
    }
  })

  setPoolsPublicData(liveData)
}

export const fetchPoolsStakingLimits = async (): Promise<void> => {
  // A pool's limit does not change, so pools that already have one are not asked again.
  const poolsWithStakingLimit = usePoolsStore
    .getState()
    .data.filter(({ stakingLimit }) => stakingLimit !== null && stakingLimit !== undefined)
    .map((pool) => pool.sousId)

  const stakingLimits = await fetchStakingLimits(poolsWithStakingLimit)

  // Pools the fetch skips (finished, BNB) get zero, which means "no limit".
  const stakingLimitData = poolsConfig
    .filter((pool) => !poolsWithStakingLimit.includes(pool.sousId))
    .map((pool) => ({ sousId: pool.sousId, stakingLimit: stakingLimits[pool.sousId] ?? BIG_ZERO }))

  setPoolsPublicData(stakingLimitData as Pool[])
}

/** The wallet whose pools were last asked for. */
let requestedAccount: string | undefined

export const fetchPoolsUserData = async (account: string): Promise<void> => {
  requestedAccount = account
  const allowances = await fetchPoolsAllowance(account)
  const stakingTokenBalances = await fetchUserBalances(account)
  const stakedBalances = await fetchUserStakeBalances(account)
  const pendingRewards = await fetchUserPendingRewards(account)

  const userData = poolsConfig.map((pool) => ({
    sousId: pool.sousId,
    allowance: allowances[pool.sousId],
    stakingTokenBalance: stakingTokenBalances[pool.sousId],
    stakedBalance: stakedBalances[pool.sousId],
    pendingReward: pendingRewards[pool.sousId],
  }))

  // The wallet changed meanwhile: these are not the stakes of the one on screen.
  if (requestedAccount !== account) return
  setPoolsUserData(userData, account)
}

export const updateUserAllowance = async (sousId: number, account: string): Promise<void> => {
  const allowances = await fetchPoolsAllowance(account)
  updatePoolsUserData({ sousId, field: 'allowance', value: allowances[sousId], account })
}

export const updateUserBalance = async (sousId: number, account: string): Promise<void> => {
  const tokenBalances = await fetchUserBalances(account)
  updatePoolsUserData({ sousId, field: 'stakingTokenBalance', value: tokenBalances[sousId], account })
}

export const updateUserStakedBalance = async (sousId: number, account: string): Promise<void> => {
  const stakedBalances = await fetchUserStakeBalances(account)
  updatePoolsUserData({ sousId, field: 'stakedBalance', value: stakedBalances[sousId], account })
}

export const updateUserPendingReward = async (sousId: number, account: string): Promise<void> => {
  const pendingRewards = await fetchUserPendingRewards(account)
  updatePoolsUserData({ sousId, field: 'pendingReward', value: pendingRewards[sousId], account })
}
