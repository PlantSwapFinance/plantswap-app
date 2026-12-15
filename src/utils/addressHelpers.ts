import { ChainId } from '@pancakeswap/sdk'
import addresses from 'config/constants/contracts'
import tokens from 'config/constants/tokens'
import { Address } from 'config/constants/types'

export const getAddress = (address: Address): string => {
  const chainId = import.meta.env.REACT_APP_CHAIN_ID
  return address[chainId] ? address[chainId] : address[ChainId.BSC]
}

export const getPlantAddress = () => {
  return getAddress(tokens.plant.address)
}

// Farming, Gardens && Vertical Gardens
export const getMasterGardenerAddress = () => {
  return getAddress(addresses.masterGardener)
}
export const getVerticalGardenAddress = () => {
  return getAddress(addresses.verticalGarden)
}
export const getCollectiblesFarmContractAddress = () => {
  return getAddress(addresses.collectiblesFarm)
}
// Foundations
export const getFoundationNonProfitAddress = () => {
  return getAddress(addresses.plantswapFoundationNonProfit)
}
export const getFixedPriceSaleAddress = () => {
  return getAddress(addresses.plantswapFixedPriceSale)
}
// Profile
export const getPlantProfileAddress = () => {
  return getAddress(addresses.plantswapProfile)
}
export const getPlantProfileExtra1Address = () => {
  return getAddress(addresses.plantswapProfileExtra1)
}
// Collectibles
export const getPlantswapGardenersAddress = () => {
  return getAddress(addresses.plantswapGardeners)
}
// Market
export const getPlantswapMarketAddress = () => {
  return getAddress(addresses.plantswapMarket)
}
// Collectibles Claiming School
export const getGardeningSchoolNftAddress = () => {
  return getAddress(addresses.gardeningSchoolNft)
}
export const getMasterGardeningSchoolNftAddress = () => {
  return getAddress(addresses.masterGardeningSchoolNft)
}
export const getPointsRewardSchoolNftAddress = () => {
  return getAddress(addresses.pointsRewardSchool)
}
export const getSharePlantswapLoveSchooldNftAddress = () => {
  return getAddress(addresses.sharePlantswapLoveSchool)
}
// Multicall
export const getMulticallAddress = () => {
  return getAddress(addresses.multiCall)
}
export const getWbnbAddress = () => {
  return getAddress(tokens.wbnb.address)
}


 // Not used anymore
export const getPlantVaultAddress = () => {
  return getAddress(addresses.plantVault)
}
export const getChainlinkOracleAddress = () => {
  return getAddress(addresses.chainlinkOracle)
}