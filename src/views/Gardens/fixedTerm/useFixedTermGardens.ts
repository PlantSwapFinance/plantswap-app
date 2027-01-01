import { useCallback, useEffect, useState } from 'react'
import fixedTermGardenAbi from 'config/abi/fixedTermGarden.json'
import masterGardenerAbi from 'config/abi/mastergardener.json'
import fixedTermGardens, { FixedTermGardenConfig } from 'config/constants/fixedTermGardens'
import useRefresh from 'hooks/useRefresh'
import { getAddress, getMasterGardenerAddress, getPlantAddress } from 'utils/addressHelpers'
import multicall, { Call } from 'utils/multicall'
import { FixedTermPosition, getOpenPositions } from './helpers'

/** The garden's own ERC20 functions are also those of PLANT. */
const ABI = [...fixedTermGardenAbi, ...masterGardenerAbi]

export interface FixedTermGardenData {
  config: FixedTermGardenConfig
  address: string
  totalStaked: bigint
  allocPoint: bigint
  depositsOpen: boolean
  /** The owner lifted every lock */
  released: boolean
  /** Undefined without a wallet */
  user?: {
    pendingReward: bigint
    allowance: bigint
    positions: FixedTermPosition[]
  }
}

export interface FixedTermGardensData {
  /** The wallet the user data is for */
  account?: string
  plantPerBlock: bigint
  totalAllocPoint: bigint
  plantBalance?: bigint
  gardens: FixedTermGardenData[]
}

/** The gardens already deployed on the current chain. */
export const getLiveFixedTermGardens = () =>
  fixedTermGardens
    .map((config) => ({ config, address: getAddress(config.contractAddress) }))
    .filter(({ address }) => Boolean(address))

const fetchFixedTermGardens = async (account?: string): Promise<FixedTermGardensData> => {
  const live = getLiveFixedTermGardens()
  const master = getMasterGardenerAddress()
  const plant = getPlantAddress()

  const globalCalls: Call[] = [
    { address: master, name: 'plantPerBlock' },
    { address: master, name: 'totalAllocPoint' },
    ...(account ? [{ address: plant, name: 'balanceOf', params: [account] }] : []),
  ]
  const getGardenCalls = (address: string): Call[] => [
    { address, name: 'activated' },
    { address, name: 'pid' },
    { address, name: 'totalStaked' },
    { address, name: 'depositsOpen' },
    { address, name: 'released' },
    ...(account
      ? [
          { address, name: 'pendingReward', params: [account] },
          { address, name: 'positionsOf', params: [account] },
          { address: plant, name: 'allowance', params: [account, address] },
        ]
      : []),
  ]

  const [[[plantPerBlock], [totalAllocPoint], plantBalance], ...perGarden] = await Promise.all([
    multicall(ABI, globalCalls),
    ...live.map(({ address }) => multicall(ABI, getGardenCalls(address))),
  ])
  // Until a garden is activated its pool id is 0, which is the pool of another garden.
  const pools = await multicall(
    ABI,
    perGarden.map(([, [pid]]) => ({ address: master, name: 'poolInfo', params: [pid] })),
  )

  return {
    account,
    plantPerBlock,
    totalAllocPoint,
    plantBalance: plantBalance?.[0],
    gardens: live.map(({ config, address }, index) => {
      const [[activated], , [totalStaked], [depositsOpen], [released], pendingReward, positions, allowance] =
        perGarden[index]
      return {
        config,
        address,
        totalStaked,
        allocPoint: activated ? pools[index].allocPoint : 0n,
        depositsOpen,
        released,
        user: account
          ? {
              pendingReward: pendingReward[0],
              allowance: allowance[0],
              positions: getOpenPositions([...positions[0]]),
            }
          : undefined,
      }
    }),
  }
}

/** Reads the fixed term gardens and the wallet's positions, again on every refresh and after `refresh()`. */
const useFixedTermGardens = (account?: string | null) => {
  const [data, setData] = useState<FixedTermGardensData | null>(null)
  const [refreshCount, setRefreshCount] = useState(0)
  const { fastRefresh } = useRefresh()

  useEffect(() => {
    let cancelled = false
    fetchFixedTermGardens(account ?? undefined)
      .then((fetched) => !cancelled && setData(fetched))
      // The last data read stays on screen
      .catch((error) => console.error('Failed to read the fixed term gardens', error))
    return () => {
      cancelled = true
    }
  }, [account, fastRefresh, refreshCount])

  const refresh = useCallback(() => setRefreshCount((count) => count + 1), [])

  // Never show the positions of the wallet connected before.
  const isCurrent = data?.account === (account ?? undefined)
  return { data: isCurrent ? data : null, refresh }
}

export default useFixedTermGardens
