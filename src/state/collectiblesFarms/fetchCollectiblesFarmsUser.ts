import collectiblesFarmsConfig from 'config/constants/collectiblesFarms'
import collectiblesFarmABI from 'config/abi/collectiblesFarmingPool.json'
import erc20ABI from 'config/abi/erc20.json'
import plantswapGardenersABI from 'config/abi/plantswapGardeners.json'
import multicall from 'utils/multicall'
import { getAddress, getPlantswapGardenersAddress } from 'utils/addressHelpers'
// import { getNftByTokenId } from 'utils/collectibles'
import BigNumber from 'bignumber.js'

const listCollectiblesFarms = collectiblesFarmsConfig.filter((c) => c.cfId)
export const fetchCollectiblesFarmsRewardTokenAllowance = async (account) => {
    const calls = listCollectiblesFarms.map((c) => ({
    address: getAddress(c.stakingRewardToken.address),
    name: 'allowance',
    params: [account, getAddress(c.collectiblesFarmingPoolContract)],
  }))

  const allowancesRewardToken = await multicall(erc20ABI, calls)
  return listCollectiblesFarms.reduce(
    (acc, collectiblesFarm, index) => ({ ...acc, [collectiblesFarm.cfId]: new BigNumber(allowancesRewardToken[index]).toJSON() }),
    {},
  ) 
}

export const fetchCollectiblesFarmsExtraRewardTokenAllowance = async (account, isExtraReward: boolean) => {
  if(isExtraReward) {
    const calls = collectiblesFarmsConfig.map((c) => ({
      address: getAddress(c.stakingExtraRewardToken.address),
      name: 'allowance',
      params: [account, getAddress(c.collectiblesFarmingPoolContract)],
    }))

    const allowancesExtraRewardToken = await multicall(erc20ABI, calls)
    return collectiblesFarmsConfig.reduce(
      (acc, collectiblesFarm, index) => ({ ...acc, [collectiblesFarm.cfId]: new BigNumber(allowancesExtraRewardToken[index]).toJSON() }),
      {},
    )
  }
  return null
}

export const fetchCollectiblesFarmsIsApprovedForAll = async (account) => {
  const calls = collectiblesFarmsConfig.map((c) => ({
    address: getPlantswapGardenersAddress(),
    name: 'isApprovedForAll',
    params: [account, getAddress(c.collectiblesFarmingPoolContract)],
  }))

  const isApprovedForAll = await multicall(plantswapGardenersABI, calls)
  return collectiblesFarmsConfig.reduce(
    (acc, collectiblesFarm, index) => ({ ...acc, [collectiblesFarm.cfId]: isApprovedForAll[index] }),
    {},
  )
}

export const fetchUserCollectiblesBalance = async (account) => {
  const calls = collectiblesFarmsConfig.map((c) => ({
   address: getAddress(c.collectiblesFarmingPoolContract),
   name: 'collectiblesBalance',
   params: [account],
 }))
 const collectiblesBalances = await multicall(collectiblesFarmABI, calls)
 const collectiblesBalance = collectiblesFarmsConfig.reduce(
   (acc, collectiblesFarm, index) => ({...acc, [collectiblesFarm.cfId]: new BigNumber(collectiblesBalances[index][0]).toJSON(), }),
   {},
 )

 return { ...collectiblesBalance }
}

export const fetchUserCollectiblesUses = async (account) => {
  const calls = collectiblesFarmsConfig.map((c) => ({
    address: getAddress(c.collectiblesFarmingPoolContract),
    name: 'collectiblesUse',
    params: [account],
  }))
  const collectiblesUse = await multicall(collectiblesFarmABI, calls)
  const collectiblesUses = collectiblesFarmsConfig.reduce(
    (acc, collectiblesFarm, index) => ({...acc, [collectiblesFarm.cfId]: new BigNumber(collectiblesUse[index][0]).toJSON(), }),
    {},
  )

  return { ...collectiblesUses }
}

export const fetchUserBalances = async (account, nftAddress = getPlantswapGardenersAddress()) => {
  const calls = collectiblesFarmsConfig.map(() => ({
    address: nftAddress,
    name: 'balanceOf',
    params: [account],
  }))
  const gardeners = await multicall(collectiblesFarmABI, calls)
  const stakedBalances = collectiblesFarmsConfig.reduce(
    (acc, collectiblesFarm, index) => ({...acc, [collectiblesFarm.cfId]: new BigNumber(gardeners[index][0].toString()).toJSON(), }),
    {},
  )

  return { ...stakedBalances }
}

/**
 * Token ids the account has staked in a farm and can harvest. The farm only keeps
 * a history of deposits, which repeats a re-staked token and keeps withdrawn ones.
 */
export const fetchUserStakedTokenIds = async (account: string, farmAddress: string): Promise<string[]> => {
  const [[depositCount]] = await multicall(collectiblesFarmABI, [
    { address: farmAddress, name: 'collectiblesUse', params: [account] },
  ])
  if (Number(depositCount) === 0) return []

  const deposits = await multicall(
    collectiblesFarmABI,
    Array.from({ length: Number(depositCount) }, (_, index) => ({
      address: farmAddress,
      name: 'collectiblesUseByUser',
      params: [account, index + 1],
    })),
  )
  const tokenIds: string[] = Array.from(new Set(deposits.map(([tokenId]) => tokenId.toString())))
  const stakes = await multicall(
    collectiblesFarmABI,
    tokenIds.map((tokenId) => ({ address: farmAddress, name: 'userCollectiblesByTokenIds', params: [account, tokenId] })),
  )

  return tokenIds.filter((_, index) => stakes[index].stakedBlock > 0n && !stakes[index].isEscrowed)
}

/**
 * The PLANT each farm owes the account, over all the collectibles it has staked there.
 * The contract counts up to its last reward update, so a harvest, which updates it first, can pay more.
 */
export const fetchUserPendingRewards = async (account: string): Promise<Record<number, string>> => {
  const pendingRewards = await Promise.all(
    collectiblesFarmsConfig.map(async ({ cfId, collectiblesFarmingPoolContract }) => {
      const address = getAddress(collectiblesFarmingPoolContract)
      const tokenIds = await fetchUserStakedTokenIds(account, address)
      if (tokenIds.length === 0) return [cfId, '0']

      // Each answer is the PLANT, the extra token and the number of blocks they were earned in.
      const answers = await multicall<bigint[][]>(
        collectiblesFarmABI,
        tokenIds.map((tokenId) => ({ address, name: 'pendingReward', params: [account, tokenId] })),
      )
      return [cfId, answers.reduce((total, [reward]) => total + reward, 0n).toString()]
    }),
  )

  return Object.fromEntries(pendingRewards)
}

export const fetchUserRewardsHarvested = async (account) => {
  const calls = collectiblesFarmsConfig.map((c) => ({
    address: getAddress(c.collectiblesFarmingPoolContract),
    name: 'rewardsHarvested',
    params: [account],
  }))
  const res = await multicall(collectiblesFarmABI, calls)
  const rewardsHarvesteds = collectiblesFarmsConfig.reduce(
    (acc, collectiblesFarm, index) => ({
      ...acc,
      [collectiblesFarm.cfId]: new BigNumber(res[index][0]).toJSON(),
    }),
    {},
  )

  return { ...rewardsHarvesteds }
}

export const fetchUserExtraRewardsHarvested = async (account) => {
  const calls = collectiblesFarmsConfig.map((c) => ({
    address: getAddress(c.collectiblesFarmingPoolContract),
    name: 'extraRewardsHarvested',
    params: [account],
  }))
  const res = await multicall(collectiblesFarmABI, calls)
  const extraRewardsHarvesteds = collectiblesFarmsConfig.reduce(
    (acc, collectiblesFarm, index) => ({
      ...acc,
      [collectiblesFarm.cfId]: new BigNumber(res[index][0]).toJSON(),
    }),
    {},
  )

  return { ...extraRewardsHarvesteds }
}

