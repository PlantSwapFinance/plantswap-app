import masterchefABI from 'config/abi/masterchef.json'
import farms from 'config/constants/farms'
import useLoader from 'hooks/useLoader'
import { getAddress, getMasterGardenerAddress } from 'utils/addressHelpers'
import { measureSecondsPerBlock, SECONDS_PER_DAY } from 'utils/blockTime'
import { getMasterchefContract } from 'utils/contractHelpers'
import { multicallv2 } from 'utils/multicall'
import { simpleRpcProvider } from 'utils/providers'
import { shortAddress } from './format'

export interface Pool {
  pid: number
  lpToken: string
  symbol: string
  allocPoint: bigint
  depositFeeBP: number
}

export interface MasterGardenerData {
  owner: string
  devaddr: string
  feeAddress: string
  plantPerBlock: bigint
  totalAllocPoint: bigint
  pools: Pool[]
  blocksPerDay: number
}

const symbolByAddress = new Map(farms.map((farm) => [getAddress(farm.lpAddresses).toLowerCase(), farm.lpSymbol]))

const loadMasterGardener = async (): Promise<MasterGardenerData> => {
  const mg = getMasterchefContract(simpleRpcProvider)
  const [owner, devaddr, feeAddress, plantPerBlock, totalAllocPoint, poolLength, secondsPerBlock] = await Promise.all([
    mg.owner(),
    mg.devaddr(),
    mg.feeAddress(),
    mg.plantPerBlock(),
    mg.totalAllocPoint(),
    mg.poolLength(),
    measureSecondsPerBlock(),
  ])
  const poolInfos = await multicallv2(
    masterchefABI,
    Array.from({ length: Number(poolLength) }, (_, pid) => ({
      address: getMasterGardenerAddress(),
      name: 'poolInfo',
      params: [pid],
    })),
  )
  return {
    owner,
    devaddr,
    feeAddress,
    plantPerBlock,
    totalAllocPoint,
    blocksPerDay: SECONDS_PER_DAY / secondsPerBlock,
    pools: poolInfos.map((info, pid) => ({
      pid,
      lpToken: info.lpToken,
      symbol: symbolByAddress.get(info.lpToken.toLowerCase()) ?? shortAddress(info.lpToken),
      allocPoint: BigInt(info.allocPoint.toString()),
      depositFeeBP: Number(info.depositFeeBP),
    })),
  }
}

/** Reads the MasterGardener's settings and pools, and rereads them on `reload`. */
const useMasterGardenerData = () => useLoader(loadMasterGardener)

export default useMasterGardenerData
