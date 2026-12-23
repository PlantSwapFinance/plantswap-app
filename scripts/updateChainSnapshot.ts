/**
 * Refreshes src/config/content/snapshot.json, the dated facts used by the
 * documentation pages: PLANT supply, MasterGardener allocation points and
 * deposit fees, pool end blocks, and Snapshot proposal results.
 *
 * Read-only. Run by hand with `yarn content:snapshot` and commit the result.
 * It is not part of `yarn build`, so a slow RPC can never break a deploy.
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { Contract, JsonRpcProvider, formatEther } from 'ethers'
import contracts from '../src/config/constants/contracts'
import pools from '../src/config/constants/pools'
import { BURN_ADDRESS } from '../src/config/constants/fundWallets'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const OUTPUT = path.join(__dirname, '..', 'src', 'config', 'content', 'snapshot.json')
const RPC_URL = process.env.BSC_RPC_URL || 'https://bsc-dataseed.bnbchain.org'
const SNAPSHOT_HUB = 'https://hub.snapshot.org/graphql'
const BLOCK_TIME_SAMPLE = 1000

const provider = new JsonRpcProvider(RPC_URL, 56, { staticNetwork: true, batchMaxCount: 5 })

const masterGardener = new Contract(
  contracts.masterGardener[56],
  [
    'function poolLength() view returns (uint256)',
    'function poolInfo(uint256) view returns (address lpToken, uint256 allocPoint, uint256 lastRewardBlock, uint256 accPlantPerShare, uint16 depositFeeBP)',
    'function totalAllocPoint() view returns (uint256)',
    'function plantPerBlock() view returns (uint256)',
  ],
  provider,
)
const plant = new Contract(
  contracts.plant[56],
  ['function totalSupply() view returns (uint256)', 'function balanceOf(address) view returns (uint256)'],
  provider,
)

const readProposals = async () => {
  const query = `{
    proposals(first: 100, where: { space: "plantswap.eth", state: "closed" }, orderBy: "created", orderDirection: desc) {
      id title end votes choices scores
    }
  }`
  const response = await fetch(SNAPSHOT_HUB, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ query }),
  })
  if (!response.ok) throw new Error(`Snapshot hub answered ${response.status}`)
  const { data } = await response.json()
  return data.proposals.map(({ id, title, end, votes, choices, scores }) => ({
    id,
    title,
    ended: new Date(end * 1000).toISOString().slice(0, 10),
    votes,
    result: choices[scores.indexOf(Math.max(...scores))],
  }))
}

const main = async () => {
  const blockNumber = await provider.getBlockNumber()
  const [block, earlier] = await Promise.all([
    provider.getBlock(blockNumber),
    provider.getBlock(blockNumber - BLOCK_TIME_SAMPLE),
  ])
  const poolCount = Number(await masterGardener.poolLength())
  const allocations = []
  for (let pid = 0; pid < poolCount; pid++) {
    const info = await masterGardener.poolInfo(pid)
    allocations.push({ pid, allocPoint: Number(info.allocPoint), depositFeeBP: Number(info.depositFeeBP) })
  }

  const finishedPools = []
  for (const pool of pools) {
    const contract = new Contract(
      pool.contractAddress[56],
      ['function bonusEndBlock() view returns (uint256)'],
      provider,
    )
    const endBlock = Number(await contract.bonusEndBlock())
    const ended = endBlock < blockNumber ? (await provider.getBlock(endBlock))?.timestamp : undefined
    if (ended) {
      finishedPools.push({ sousId: pool.sousId, endBlock, ended: new Date(ended * 1000).toISOString().slice(0, 10) })
    }
  }

  const snapshot = {
    date: new Date(block.timestamp * 1000).toISOString().slice(0, 10),
    block: blockNumber,
    blockTimeSeconds: Number(((block.timestamp - earlier.timestamp) / BLOCK_TIME_SAMPLE).toFixed(2)),
    plantPerBlock: Number(formatEther(await masterGardener.plantPerBlock())),
    totalAllocPoint: Number(await masterGardener.totalAllocPoint()),
    totalSupply: Math.floor(Number(formatEther(await plant.totalSupply()))),
    burned: Math.floor(Number(formatEther(await plant.balanceOf(BURN_ADDRESS)))),
    // Only pools that earn PLANT or charge a fee; the rest are retired.
    allocations: allocations.filter(({ allocPoint, depositFeeBP }) => allocPoint > 0 || depositFeeBP > 0),
    finishedPools,
    proposals: await readProposals(),
  }

  fs.writeFileSync(OUTPUT, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8')
  // eslint-disable-next-line no-console
  console.log(`[snapshot] wrote block ${blockNumber} (${snapshot.date}) to ${OUTPUT}`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
