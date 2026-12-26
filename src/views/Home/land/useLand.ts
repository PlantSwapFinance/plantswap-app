import { useEffect, useMemo, useState } from 'react'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import useRefresh from 'hooks/useRefresh'
import { usePriceCakeBusd } from 'state/farms/hooks'
import { fetchFarmUserData, fetchFarmsPublicData, nonArchivedFarms, useFarmsStore } from 'state/farms/store'
import { fetchVerticalGardensUserData, useVerticalGardensStore } from 'state/verticalGardens/store'
import {
  DEMO_SCENE,
  LandPosition,
  LandScene,
  getFarmPositions,
  getTotalUsd,
  getVerticalGardenPositions,
  toLandScene,
  toSeedScene,
} from './landModel'
import { getProtocolGrowth } from './protocolGrowth'

/**
 * - `demo`: no wallet, so the land is an example.
 * - `loading`: the wallet's stakes are being read.
 * - `failed`: they could not be read. They are asked for again at every refresh.
 * - `ready`: the land shows them.
 */
export type LandStatus = 'demo' | 'loading' | 'failed' | 'ready'

export interface Land {
  status: LandStatus
  positions: LandPosition[]
  totalUsd: number
  /** Some of the stakes could not be read, so there may be more than what is shown. */
  incomplete: boolean
  scene: LandScene
}

const ALL_PIDS = nonArchivedFarms.map(({ pid }) => pid)
/** PLANT, BNB and CAKE get their prices from these farms. */
const PRICE_PIDS = [4, 28, 29]

const readVerticalGardens = (account: string) =>
  fetchVerticalGardensUserData(account).catch((error) => {
    console.error('Failed to fetch vertical gardens user data', error)
  })

/**
 * The connected wallet's stakes as a plot of land. It reads the same stores as
 * the Farms, Gardens and Vertical Gardens pages, so the amounts are theirs.
 * Without a wallet it fetches nothing, and the plant is the protocol's: it
 * grows with `burned`, the PLANT burned so far.
 */
const useLand = (burned: number | undefined): Land => {
  const { account } = useActiveWeb3React()
  const { slowRefresh } = useRefresh()
  const cakePrice = usePriceCakeBusd()
  const farms = useFarmsStore((state) => state.data)
  const farmsAccount = useFarmsStore((state) => state.userDataAccount)
  const gardens = useVerticalGardensStore((state) => state.data)
  const gardensAccount = useVerticalGardensStore((state) => state.userDataAccount)
  /** The wallet for which an answer, good or bad, has come. */
  const [answeredFor, setAnsweredFor] = useState<string>()

  useEffect(() => {
    if (!account) {
      setAnsweredFor(undefined)
      return undefined
    }
    let current = true
    Promise.all([fetchFarmUserData({ account, pids: ALL_PIDS }), readVerticalGardens(account)]).then(() => {
      if (current) setAnsweredFor(account)
    })
    return () => {
      current = false
    }
  }, [account, slowRefresh])

  // A harvest of the previous wallet can end after the switch, and brings its vertical gardens back.
  useEffect(() => {
    if (account && answeredFor === account && gardensAccount && gardensAccount !== account) readVerticalGardens(account)
  }, [account, answeredFor, gardensAccount])

  const hasFarms = Boolean(account) && farmsAccount === account
  const hasGardens = Boolean(account) && gardensAccount === account

  const positions = useMemo(
    () => [
      ...(hasFarms ? getFarmPositions(farms, cakePrice) : []),
      ...(hasGardens ? getVerticalGardenPositions(gardens, cakePrice) : []),
    ],
    // `cakePrice` is a new object on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [hasFarms, hasGardens, farms, gardens, cakePrice.toString()],
  )

  // Prices are only needed for what the wallet has a stake in.
  const pricedPids = positions
    .filter(({ kind }) => kind !== 'verticalGarden')
    .map(({ sourceId }) => sourceId)
    .join()
  const needsPrices = positions.length > 0
  useEffect(() => {
    if (!needsPrices) return
    const pids = pricedPids ? pricedPids.split(',').map(Number) : []
    fetchFarmsPublicData([...new Set([...PRICE_PIDS, ...pids])])
  }, [needsPrices, pricedPids, slowRefresh])

  let status: LandStatus = 'demo'
  if (account) {
    if (hasFarms && hasGardens) status = 'ready'
    else if (answeredFor !== account) status = 'loading'
    else status = positions.length > 0 ? 'ready' : 'failed'
  }

  const demoGrowth = getProtocolGrowth(burned)
  const scene = useMemo(() => {
    if (!account) return { ...DEMO_SCENE, growth: demoGrowth }
    return status === 'ready' ? toLandScene(account, positions) : toSeedScene(account)
  }, [account, status, positions, demoGrowth])

  return {
    status,
    positions: status === 'ready' ? positions : [],
    totalUsd: getTotalUsd(positions),
    incomplete: status === 'ready' && !(hasFarms && hasGardens),
    scene,
  }
}

export default useLand
