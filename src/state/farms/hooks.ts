import { useEffect, useMemo, useState } from 'react'
import BigNumber from 'bignumber.js'
import { BIG_ZERO } from 'utils/bigNumber'
import { getBalanceAmount } from 'utils/formatBalance'
import { farmsConfig } from 'config/constants'
import useRefresh from 'hooks/useRefresh'
import { readRecordedPlantPrice, recordPlantPrice } from './plantPriceRecord'
import { fetchFarmUserData, fetchFarmsPublicData, nonArchivedFarms, useFarmsStore } from './store'
import { Farm, FarmsState } from '../types'
import useActiveWeb3React from '../../hooks/useActiveWeb3React'

export const usePollFarmsData = (includeArchive = false) => {
  const { slowRefresh } = useRefresh()
  const { account } = useActiveWeb3React()

  useEffect(() => {
    const farmsToFetch = includeArchive ? farmsConfig : nonArchivedFarms
    const pids = farmsToFetch.map((farmToFetch) => farmToFetch.pid)

    fetchFarmsPublicData(pids)

    if (account) {
      fetchFarmUserData({ account, pids })
    }
  }, [includeArchive, slowRefresh, account])
}

/**
 * Fetches the "core" farm data used globally
 * 251 = CAKE-BNB LP
 * 252 = BUSD-BNB LP
 */
export const usePollCoreFarmData = () => {
  const { fastRefresh } = useRefresh()

  useEffect(() => {
    fetchFarmsPublicData([4, 28])
  }, [fastRefresh])
}

export const useFarms = (): FarmsState => {
  return useFarmsStore()
}

export const useFarmFromPid = (pid): Farm => {
  return useFarmsStore((state) => state.data.find((f) => f.pid === pid))
}

export const useFarmFromLpSymbol = (lpSymbol: string): Farm => {
  return useFarmsStore((state) => state.data.find((f) => f.lpSymbol === lpSymbol))
}

export const useFarmUser = (pid) => {
  const farm = useFarmFromPid(pid)

  return {
    allowance: farm.userData ? new BigNumber(farm.userData.allowance) : BIG_ZERO,
    tokenBalance: farm.userData ? new BigNumber(farm.userData.tokenBalance) : BIG_ZERO,
    stakedBalance: farm.userData ? new BigNumber(farm.userData.stakedBalance) : BIG_ZERO,
    earnings: farm.userData ? new BigNumber(farm.userData.earnings) : BIG_ZERO,
  }
}

// Return the base token price for a farm, from a given pid
export const useBusdPriceFromPid = (pid: number): BigNumber => {
  const farm = useFarmFromPid(pid)
  return new BigNumber(farm?.token.busdPrice ?? '0')
}

export const useLpTokenPrice = (symbol: string) => {
  const farm = useFarmFromLpSymbol(symbol)
  const farmTokenPriceInUsd = useBusdPriceFromPid(farm.pid)
  // A single token garden has no LP token: what is staked is the token itself.
  if (farm.isTokenOnly) return farmTokenPriceInUsd

  let lpTokenPrice = BIG_ZERO

  if (farm.lpTotalSupply && farm.lpTotalInQuoteToken) {
    // Total value of base token in LP
    const valueOfBaseTokenInFarm = farmTokenPriceInUsd.times(farm.tokenAmountTotal)
    // Double it to get overall value in LP
    const overallValueOfAllTokensInFarm = valueOfBaseTokenInFarm.times(2)
    // Divide total value of all tokens, by the number of LP tokens
    const totalLpTokens = getBalanceAmount(new BigNumber(farm.lpTotalSupply))
    lpTokenPrice = overallValueOfAllTokensInFarm.div(totalLpTokens)
  }

  return lpTokenPrice
}

// /!\ Deprecated , use the BUSD hook in /hooks

export const usePriceBnbBusd = (): BigNumber => {
  const bnbBusdFarm = useFarmFromPid(28)
  return new BigNumber(bnbBusdFarm?.token.busdPrice ?? '0')
}

export const usePricePlantBusd = (): BigNumber => {
  // Undefined until the farms have loaded
  const price = useFarmFromPid(4)?.token.busdPrice
  const [recordedPrice, setRecordedPrice] = useState<string>()

  useEffect(() => {
    if (price !== undefined) {
      recordPlantPrice(price).catch(console.error)
      return undefined
    }
    let isCurrent = true
    readRecordedPlantPrice()
      .then((value) => {
        if (isCurrent && value) setRecordedPrice(value)
      })
      .catch(() => undefined)
    return () => {
      isCurrent = false
    }
  }, [price])

  // The on-chain price wins; the recorded one only stands in until it is there.
  return useMemo(() => new BigNumber(price ?? recordedPrice ?? '0'), [price, recordedPrice])
}

export const usePriceCakeBusd = (): BigNumber => {
  const cakeFarm = useFarmFromPid(29)
  return new BigNumber(cakeFarm?.token.busdPrice ?? '0')
}
