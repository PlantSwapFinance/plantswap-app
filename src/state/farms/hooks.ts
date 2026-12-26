import { useEffect, useState } from 'react'
import BigNumber from 'bignumber.js'
import { BIG_ZERO } from 'utils/bigNumber'
import { getBalanceAmount } from 'utils/formatBalance'
import { farmsConfig } from 'config/constants'
import useRefresh from 'hooks/useRefresh'
import { nanoid } from 'nanoid'
import unchainedDatas from 'utils/calls/unchainedDatas'
import { fetchFarmUserData, fetchFarmsPublicData, nonArchivedFarms, useFarmsStore } from './store'
import { Farm, FarmsState } from '../types'
import useActiveWeb3React from '../../hooks/useActiveWeb3React'

interface UnchainedData {
  dataType: string
  value: string
  dateAdded: Date
  dateUpdated: Date
}

interface UnchainedLogData extends UnchainedData {
  dataId: string
  userId: string
}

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
  const [dataCheck, setDataCheck] = useState(false)
  const [dataMissingCheck, setDataMissingCheck] = useState(false)
  const plantBnbFarm = useFarmFromPid(4)
  // Guard both `plantBnbFarm` (missing until the farms store hydrates) and
  // `busdPrice` (the field is optional on Farm). Without this, the initial
  // render would pass `undefined` to `new BigNumber`, throwing
  // `[BigNumber Error] BigNumber, string, number, or BigInt expected: undefined`
  // and white-paging <Menu>.
  const plantBnbBusdPrice = plantBnbFarm?.token.busdPrice
  const [unchainedPrice, setUnchainedPrice] = useState<string>(plantBnbBusdPrice)

  if (plantBnbBusdPrice !== undefined) {
    const priceData: UnchainedData = {
      dataType: 'plantPrice',
      value: plantBnbBusdPrice,
      dateAdded: new Date(),
      dateUpdated: new Date(),
    }
    const priceLogData: UnchainedLogData = {
      ...priceData,
      dataId: nanoid(),
      userId: 'test',
    }
    if (!dataCheck) {
      setDataCheck(true)
      unchainedDatas
        .readUnchainedDatasByDataType('plantPrice')
        .then((foundUnchainedData) => {
          if (foundUnchainedData[0] !== undefined && foundUnchainedData[0].data !== undefined) {
            unchainedDatas.updateUnchainedDatas(foundUnchainedData[0].id, priceData)
          } else {
            unchainedDatas.createUnchainedDatas(priceData)
          }
        })
        .catch(() => {
          unchainedDatas.createUnchainedDatas(priceData)
        })
      unchainedDatas.createUnchainedLogDatas(priceLogData)
    }
  } else {
    // eslint-disable-next-line
    if (!dataMissingCheck) {
      setDataMissingCheck(true)
      unchainedDatas.readUnchainedDatasByDataType('plantPrice').then((foundUnchainedData) => {
        if (foundUnchainedData[0] !== undefined && foundUnchainedData[0].data !== undefined) {
          setUnchainedPrice(foundUnchainedData[0].data.value)
        }
      })
    }
  }
  // The on-chain price wins as soon as the farms have loaded. `unchainedPrice`
  // is only the stand-in until then: it keeps the value it had when the
  // component mounted, which is undefined when it mounted before the farms.
  return new BigNumber(plantBnbBusdPrice ?? unchainedPrice ?? '0')
}

export const usePriceCakeBusd = (): BigNumber => {
  const cakeFarm = useFarmFromPid(29)
  return new BigNumber(cakeFarm?.token.busdPrice ?? '0')
}
