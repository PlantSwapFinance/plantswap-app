import BigNumber from 'bignumber.js'
import verticalGardensConfig from 'config/constants/verticalGardens'
import verticalGardenABI from 'config/abi/verticalGardens.json'
import masterchefABI from 'config/abi/masterchef.json'
import plantABI from 'config/abi/plant.json'
import wbnbABI from 'config/abi/weth.json'
import { VerticalGardenConfig } from 'config/constants/types'
import multicall from 'utils/multicall'
import { getAddress, getMasterGardenerAddress, getWbnbAddress } from 'utils/addressHelpers'
import { simpleRpcProvider } from 'utils/providers'

// A past block never changes, so each one is read once.
const blockTimestamps = new Map<number, number>()

const getBlockTimestamp = async (blockNumber: number): Promise<number> => {
  if (!blockTimestamps.has(blockNumber)) {
    const block = await simpleRpcProvider.getBlock(blockNumber)
    blockTimestamps.set(blockNumber, block.timestamp)
  }
  return blockTimestamps.get(blockNumber)
}

interface RewardUpdateBlocks {
  vgId?: number
  lastRewardUpdateBlock?: string
  lastRewardUpdateBlockPrevious?: string
}

/** Seconds between the last two reward updates of each garden. Leaves out gardens it cannot read. */
export const fetchRewardUpdateSeconds = async (verticalGardens: RewardUpdateBlocks[]) => {
  const results = await Promise.all(
    verticalGardens.map(async ({ vgId, lastRewardUpdateBlock, lastRewardUpdateBlockPrevious }) => {
      // Zero until the garden has been updated twice.
      if (!(Number(lastRewardUpdateBlockPrevious) > 0)) return null
      try {
        const [last, previous] = await Promise.all([
          getBlockTimestamp(Number(lastRewardUpdateBlock)),
          getBlockTimestamp(Number(lastRewardUpdateBlockPrevious)),
        ])
        return { vgId, lastRewardUpdateSeconds: last - previous }
      } catch (error) {
        console.warn(`Could not read when vertical garden ${vgId} was updated`, error)
        return null
      }
    }),
  )
  return results.filter(Boolean)
}

/**
 * PLANT the MasterGardener mints for each garden per block, from its allocation points now.
 * A garden is the only staker of its MasterGardener pool, so it gets the pool's whole share.
 * Empty when the MasterGardener cannot be read.
 */
export const fetchPlantPerBlock = async (verticalGardens: VerticalGardenConfig[]) => {
  const address = getMasterGardenerAddress()
  try {
    const [[plantPerBlock], [totalAllocPoint], ...pools] = await multicall(masterchefABI, [
      { address, name: 'plantPerBlock' },
      { address, name: 'totalAllocPoint' },
      ...verticalGardens.map(({ verticalGardenMasterGardenerPId }) => ({
        address,
        name: 'poolInfo',
        params: [verticalGardenMasterGardenerPId],
      })),
    ])
    return verticalGardens.map(({ vgId }, index) => ({
      vgId,
      plantPerBlock: new BigNumber(plantPerBlock.toString())
        .times(pools[index].allocPoint.toString())
        .div(totalAllocPoint.toString())
        .toJSON(),
    }))
  } catch (error) {
    console.warn('Could not read the PLANT allocation of the vertical gardens', error)
    return []
  }
}

export const fetchVerticalGardenTotalStaked = async () => { // NEW
  const verticalGardensTotalStaked = verticalGardensConfig.filter((v) => v.vgId)
  const callsTotalStaked = verticalGardensTotalStaked.map((verticalGardenConfig) => {
    return {
      address: getAddress(verticalGardenConfig.verticalGardenContractAddress),
      name: 'totalStakedToken',
    }
  })
  const callsPooledStake = verticalGardensTotalStaked.map((verticalGardenConfig) => ({
    address: getAddress(verticalGardenConfig.verticalGardenContractAddress),
    name: 'userInfoInStakedTokenMasterChef',
  }))
  const callsTotalStakedEachBlock = verticalGardensTotalStaked.map((verticalGardenConfig) => {
    return {
      address: getAddress(verticalGardenConfig.verticalGardenContractAddress),
      name: 'totalStakedTokenEachBlock',
    }
  })
  const callsTotalPendingStakedRewardToSplit = verticalGardensTotalStaked.map((verticalGardenConfig) => {
    return {
      address: getAddress(verticalGardenConfig.verticalGardenContractAddress),
      name: 'totalPendingRewardTokenToSplit',
    }
  })
  const callsTotalPendingPlantRewardToSplit = verticalGardensTotalStaked.map((verticalGardenConfig) => {
    return {
      address: getAddress(verticalGardenConfig.verticalGardenContractAddress),
      name: 'totalPendingPlantRewardToSplit',
    }
  })
  const callsPendingStakedInStakedMasterChef = verticalGardensTotalStaked.map((verticalGardenConfig) => {
    return {
      address: getAddress(verticalGardenConfig.verticalGardenContractAddress),
      name: 'pendingStakedTokenInStakedTokenMasterChef',
    }
  })
  const callsPendingPlantInPlantMasterGardener = verticalGardensTotalStaked.map((verticalGardenConfig) => {
    return {
      address: getAddress(verticalGardenConfig.verticalGardenContractAddress),
      name: 'pendingPlantInPlantMasterGardener',
    }
  })

  const callsFreezeContractTillBlocks = verticalGardensTotalStaked.map((verticalGardenConfig) => {
    return {
      address: getAddress(verticalGardenConfig.verticalGardenContractAddress),
      name: 'freezeContractTillBlock',
    }
  })
  const callsLastRewardUpdateBlock = verticalGardensTotalStaked.map((verticalGardenConfig) => {
    return {
      address: getAddress(verticalGardenConfig.verticalGardenContractAddress),
      name: 'lastUpdBlockNumber',
    }
  })

  const callsLastRewardUpdateBlockPrevious = verticalGardensTotalStaked.map((verticalGardenConfig) => {
    return {
      address: getAddress(verticalGardenConfig.verticalGardenContractAddress),
      name: 'lastUpdBlockNumberPrevious',
    }
  })

  const callsLastRewardUpdateTotalStakedToken = verticalGardensTotalStaked.map((verticalGardenConfig) => {
    return {
      address: getAddress(verticalGardenConfig.verticalGardenContractAddress),
      name: 'lastUpdTotalStakedToken',
    }
  })

  const callsLastRewardUpdateRewardTokenGained = verticalGardensTotalStaked.map((verticalGardenConfig) => {
    return {
      address: getAddress(verticalGardenConfig.verticalGardenContractAddress),
      name: 'lastUpdRewardTokenGained',
    }
  })

  const callsLastRewardUpdatePlantGained = verticalGardensTotalStaked.map((verticalGardenConfig) => {
    return {
      address: getAddress(verticalGardenConfig.verticalGardenContractAddress),
      name: 'lastUpdPlantGained',
    }
  })

  const totalStakeds = await multicall(verticalGardenABI, callsTotalStaked)
  const pooledStakes = await multicall(verticalGardenABI, callsPooledStake)
  const totalStakedEachBlocks = await multicall(verticalGardenABI, callsTotalStakedEachBlock)
  const totalPendingStakedRewardToSplits = await multicall(verticalGardenABI, callsTotalPendingStakedRewardToSplit)
  const totalPendingPlantRewardToSplits = await multicall(verticalGardenABI, callsTotalPendingPlantRewardToSplit)
  const pendingStakedInStakedMasterChefs = await multicall(verticalGardenABI, callsPendingStakedInStakedMasterChef)
  const pendingPlantInPlantMasterGardeners = await multicall(verticalGardenABI, callsPendingPlantInPlantMasterGardener)
  const freezeContractTillBlocks = await multicall(verticalGardenABI, callsFreezeContractTillBlocks)
  const lastRewardUpdateBlocks = await multicall(verticalGardenABI, callsLastRewardUpdateBlock)
  const lastRewardUpdateBlockPreviouss = await multicall(verticalGardenABI, callsLastRewardUpdateBlockPrevious)
  const lastRewardUpdateTotalStakedTokens = await multicall(verticalGardenABI, callsLastRewardUpdateTotalStakedToken)
  const lastRewardUpdateRewardTokenGaineds = await multicall(verticalGardenABI, callsLastRewardUpdateRewardTokenGained)
  const lastRewardUpdatePlantGaineds = await multicall(verticalGardenABI, callsLastRewardUpdatePlantGained)


  return verticalGardensTotalStaked.map((plantVerticalGardenConfig, index) => {
    const totalStaked = totalStakeds[index]
    const totalStakedEachBlock = totalStakedEachBlocks[index]
    const totalPendingStakedRewardToSplit = totalPendingStakedRewardToSplits[index]
    const totalPendingPlantRewardToSplit = totalPendingPlantRewardToSplits[index]
    const pendingStakedInStakedMasterChef = pendingStakedInStakedMasterChefs[index]
    const pendingPlantInPlantMasterGardener = pendingPlantInPlantMasterGardeners[index]
    const freezeContractTillBlock = freezeContractTillBlocks[index]
    const lastRewardUpdateBlock = lastRewardUpdateBlocks[index]
    const lastRewardUpdateBlockPrevious = lastRewardUpdateBlockPreviouss[index]
    const lastRewardUpdateTotalStakedToken = lastRewardUpdateTotalStakedTokens[index]
    const lastRewardUpdateRewardTokenGained = lastRewardUpdateRewardTokenGaineds[index]
    const lastRewardUpdatePlantGained = lastRewardUpdatePlantGaineds[index]
    return {
      vgId: plantVerticalGardenConfig.vgId,
      totalStaked: new BigNumber(totalStaked.toString()).toJSON(),
      pooledStake: new BigNumber(pooledStakes[index][0].toString()).toJSON(),
      totalStakedEachBlock: new BigNumber(totalStakedEachBlock.toString()).toJSON(),
      totalPendingStakedRewardToSplit: new BigNumber(totalPendingStakedRewardToSplit.toString()).toJSON(),
      totalPendingPlantRewardToSplit: new BigNumber(totalPendingPlantRewardToSplit.toString()).toJSON(),
      pendingStakedInStakedMasterChef: new BigNumber(pendingStakedInStakedMasterChef.toString()).toJSON(),
      pendingPlantInPlantMasterGardener: new BigNumber(pendingPlantInPlantMasterGardener.toString()).toJSON(),
      freezeContractTillBlock: new BigNumber(freezeContractTillBlock.toString()).toJSON(),
      lastRewardUpdateBlock: new BigNumber(lastRewardUpdateBlock.toString()).toJSON(),
      lastRewardUpdateBlockPrevious: new BigNumber(lastRewardUpdateBlockPrevious.toString()).toJSON(),
      lastRewardUpdateTotalStakedToken: new BigNumber(lastRewardUpdateTotalStakedToken.toString()).toJSON(),
      lastRewardUpdateRewardTokenGained: new BigNumber(lastRewardUpdateRewardTokenGained.toString()).toJSON(),
      lastRewardUpdatePlantGained: new BigNumber(lastRewardUpdatePlantGained.toString()).toJSON(),
    }
  })
}

export const fetchVerticalGardenInfo = async () => { // NEW
  const verticalGardensInfo = verticalGardensConfig.filter((v) => v.vgId !== 0)
  const callsDepositActive = verticalGardensInfo.map((verticalGardenConfig) => {
    return {
      address: getAddress(verticalGardenConfig.verticalGardenContractAddress),
      name: 'depositActive',
    }
  })
  const callsFreezeContract = verticalGardensInfo.map((verticalGardenConfig) => {
    return {
      address: getAddress(verticalGardenConfig.verticalGardenContractAddress),
      name: 'freezeContract',
    }
  })
  const callsFreezeContractTillBlocks = verticalGardensInfo.map((verticalGardenConfig) => {
    return {
      address: getAddress(verticalGardenConfig.verticalGardenContractAddress),
      name: 'freezeContractTillBlock',
    }
  })
  const callsLastRewardUpdateBlock = verticalGardensInfo.map((verticalGardenConfig) => {
    return {
      address: getAddress(verticalGardenConfig.verticalGardenContractAddress),
      name: 'lastUpdBlockNumber',
    }
  })

  const callsLastRewardUpdateBlockPrevious = verticalGardensInfo.map((verticalGardenConfig) => {
    return {
      address: getAddress(verticalGardenConfig.verticalGardenContractAddress),
      name: 'lastUpdBlockNumberPrevious',
    }
  })

  const callsLastRewardUpdateTotalStakedToken = verticalGardensInfo.map((verticalGardenConfig) => {
    return {
      address: getAddress(verticalGardenConfig.verticalGardenContractAddress),
      name: 'lastUpdTotalStakedToken',
    }
  })

  const callsLastRewardUpdateRewardTokenGained = verticalGardensInfo.map((verticalGardenConfig) => {
    return {
      address: getAddress(verticalGardenConfig.verticalGardenContractAddress),
      name: 'lastUpdRewardTokenGained',
    }
  })

  const callsLastRewardUpdatePlantGained = verticalGardensInfo.map((verticalGardenConfig) => {
    return {
      address: getAddress(verticalGardenConfig.verticalGardenContractAddress),
      name: 'lastUpdPlantGained',
    }
  })

  const depositActives = await multicall(verticalGardenABI, callsDepositActive)
  const freezeContracts = await multicall(verticalGardenABI, callsFreezeContract)
  const freezeContractTillBlocks = await multicall(verticalGardenABI, callsFreezeContractTillBlocks)
  const lastRewardUpdateBlocks = await multicall(verticalGardenABI, callsLastRewardUpdateBlock)
  const lastRewardUpdateBlockPreviouss = await multicall(verticalGardenABI, callsLastRewardUpdateBlockPrevious)
  const lastRewardUpdateTotalStakedTokens = await multicall(verticalGardenABI, callsLastRewardUpdateTotalStakedToken)
  const lastRewardUpdateRewardTokenGaineds = await multicall(verticalGardenABI, callsLastRewardUpdateRewardTokenGained)
  const lastRewardUpdatePlantGaineds = await multicall(verticalGardenABI, callsLastRewardUpdatePlantGained)


  return verticalGardensInfo.map((plantVerticalGardenConfig, index) => {
    const depositActive = depositActives[index]
    const freezeContract = freezeContracts[index]
    const freezeContractTillBlock = freezeContractTillBlocks[index]
    const lastRewardUpdateBlock = lastRewardUpdateBlocks[index]
    const lastRewardUpdateBlockPrevious = lastRewardUpdateBlockPreviouss[index]
    const lastRewardUpdateTotalStakedToken = lastRewardUpdateTotalStakedTokens[index]
    const lastRewardUpdateRewardTokenGained = lastRewardUpdateRewardTokenGaineds[index]
    const lastRewardUpdatePlantGained = lastRewardUpdatePlantGaineds[index]
    return {
      vgId: plantVerticalGardenConfig.vgId,
      depositActive: depositActive.toJSON(),
      freezeContract: freezeContract.toJSON(),
      freezeContractTillBlock: new BigNumber(freezeContractTillBlock.toString()).toJSON(),
      lastRewardUpdateBlock: new BigNumber(lastRewardUpdateBlock.toString()).toJSON(),
      lastRewardUpdateBlockPrevious: new BigNumber(lastRewardUpdateBlockPrevious.toString()).toJSON(),
      lastRewardUpdateTotalStakedToken: new BigNumber(lastRewardUpdateTotalStakedToken.toString()).toJSON(),
      lastRewardUpdateRewardTokenGained: new BigNumber(lastRewardUpdateRewardTokenGained.toString()).toJSON(),
      lastRewardUpdatePlantGained: new BigNumber(lastRewardUpdatePlantGained.toString()).toJSON(),
    }
  })
}


export const fetchVerticalGardensTotalStatking = async () => { // OLD
  const nonBnbVerticalGardens = verticalGardensConfig.filter((v) => v.stakingToken.symbol !== 'BNB')
  const bnbVerticalGarden = verticalGardensConfig.filter((v) => v.stakingToken.symbol === 'BNB')

  const callsNonBnbVerticalGardens = nonBnbVerticalGardens.map((verticalGardenConfig) => {
    return {
      address: getAddress(verticalGardenConfig.stakingToken.address),
      name: 'balanceOf',
      params: [getAddress(verticalGardenConfig.verticalGardenContractAddress)],
    }
  })

  const callsBnbVerticalGardens = bnbVerticalGarden.map((verticalGardenConfig) => {
    return {
      address: getWbnbAddress(),
      name: 'balanceOf',
      params: [getAddress(verticalGardenConfig.verticalGardenContractAddress)],
    }
  })

  const nonBnbVerticalGardensTotalStaked = await multicall(plantABI, callsNonBnbVerticalGardens)
  const bnbVerticalGardensTotalStaked = await multicall(wbnbABI, callsBnbVerticalGardens)

  return [
    ...nonBnbVerticalGardens.map((v, index) => ({
      vgId: v.vgId,
      totalStaked: new BigNumber(nonBnbVerticalGardensTotalStaked[index].toString()).toJSON(),
    })),
    ...bnbVerticalGarden.map((v, index) => ({
      vgId: v.vgId,
      totalStaked: new BigNumber(bnbVerticalGardensTotalStaked[index].toString()).toJSON(),
    })),
  ]
}
