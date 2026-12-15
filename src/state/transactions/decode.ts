import { ChainId, WETH9 } from '@pancakeswap/sdk'
import { Interface } from 'ethers'
import contracts from 'config/constants/contracts'
import pools from 'config/constants/pools'
import verticalGardens from 'config/constants/verticalGardens'
import { PoolCategory } from 'config/constants/types'
import { ROUTER_ADDRESS } from 'config/constants'
import masterchefAbi from 'config/abi/masterchef.json'
import verticalGardensAbi from 'config/abi/verticalGardens.json'
import plantswapCollectiblesFarmingAbi from 'config/abi/plantswapCollectiblesFarming.json'
import plantswapGardenersAbi from 'config/abi/plantswapGardeners.json'
import plantswapFoundationNonProfitAbi from 'config/abi/plantswapFoundationNonProfit.json'
import plantswapMarketAbi from 'config/abi/plantswapMarket.json'
import profileAbi from 'config/abi/plantswapGardenersProfile.json'
import profileExtra1Abi from 'config/abi/plantswapGardenersProfileExtra1.json'
import gardeningSchoolNftAbi from 'config/abi/gardeningSchool.json'
import masterGardeningSchoolNftAbi from 'config/abi/masterGardeningSchool.json'
import pointsRewardSchoolAbi from 'config/abi/pointsRewardSchool.json'
import sharePlantswapLoveSchooldAbi from 'config/abi/sharePlantswapLoveSchoold.json'
import plantAbi from 'config/abi/plant.json'
import sousChefAbi from 'config/abi/sousChef.json'
import sousChefV2Abi from 'config/abi/sousChefV2.json'
import sousChefBnbAbi from 'config/abi/sousChefBnb.json'
import wethAbi from 'config/abi/weth.json'
import erc20Abi from 'config/abi/erc20.json'

// Router (PancakeSwap V2 compatible) functions used by the swap and liquidity screens.
const routerAbi = [
  'function swapExactTokensForTokens(uint256 amountIn, uint256 amountOutMin, address[] path, address to, uint256 deadline)',
  'function swapTokensForExactTokens(uint256 amountOut, uint256 amountInMax, address[] path, address to, uint256 deadline)',
  'function swapExactETHForTokens(uint256 amountOutMin, address[] path, address to, uint256 deadline) payable',
  'function swapETHForExactTokens(uint256 amountOut, address[] path, address to, uint256 deadline) payable',
  'function swapExactTokensForETH(uint256 amountIn, uint256 amountOutMin, address[] path, address to, uint256 deadline)',
  'function swapTokensForExactETH(uint256 amountOut, uint256 amountInMax, address[] path, address to, uint256 deadline)',
  'function swapExactTokensForTokensSupportingFeeOnTransferTokens(uint256 amountIn, uint256 amountOutMin, address[] path, address to, uint256 deadline)',
  'function swapExactETHForTokensSupportingFeeOnTransferTokens(uint256 amountOutMin, address[] path, address to, uint256 deadline) payable',
  'function swapExactTokensForETHSupportingFeeOnTransferTokens(uint256 amountIn, uint256 amountOutMin, address[] path, address to, uint256 deadline)',
  'function addLiquidity(address tokenA, address tokenB, uint256 amountADesired, uint256 amountBDesired, uint256 amountAMin, uint256 amountBMin, address to, uint256 deadline)',
  'function addLiquidityETH(address token, uint256 amountTokenDesired, uint256 amountTokenMin, uint256 amountETHMin, address to, uint256 deadline) payable',
  'function removeLiquidity(address tokenA, address tokenB, uint256 liquidity, uint256 amountAMin, uint256 amountBMin, address to, uint256 deadline)',
  'function removeLiquidityETH(address token, uint256 liquidity, uint256 amountTokenMin, uint256 amountETHMin, address to, uint256 deadline)',
]

interface ContractEntry {
  address: string // lowercase
  name: string
  abis: Interface[]
}

export interface DecodedCall {
  contractAddress: string | null
  contractName: string | null
  action: string | null
  params: Record<string, unknown> | null
}

const toInterfaces = (abis: unknown[]) => abis.map((abi) => new Interface(abi as any))

const pick = (addresses: unknown, chainId: number): string | undefined => {
  const address = (addresses as Record<number, string> | undefined)?.[chainId]
  return address ? address.toLowerCase() : undefined
}

/**
 * Known contracts on a chain, with the ABIs to try against their calls, in order.
 * Anything not listed here is decoded against the ERC20 ABI only (approve, transfer...).
 */
const registry = (chainId: number): ContractEntry[] => {
  const entries: ContractEntry[] = []
  const add = (address: string | undefined, name: string, abis: unknown[]) => {
    if (address) entries.push({ address, name, abis: toInterfaces(abis) })
  }

  add(pick(contracts.masterGardener, chainId), 'masterGardener', [masterchefAbi])
  add(pick(contracts.verticalGarden, chainId), 'verticalGarden', [verticalGardensAbi])
  add(pick(contracts.collectiblesFarm, chainId), 'collectiblesFarm', [plantswapCollectiblesFarmingAbi])
  add(pick(contracts.plantswapGardeners, chainId), 'plantswapGardeners', [plantswapGardenersAbi])
  add(pick(contracts.plantswapFoundationNonProfit, chainId), 'foundationNonProfit', [plantswapFoundationNonProfitAbi])
  add(pick(contracts.plantswapMarket, chainId), 'market', [plantswapMarketAbi])
  add(pick(contracts.plantswapProfile, chainId), 'profile', [profileAbi])
  add(pick(contracts.plantswapProfileExtra1, chainId), 'profileExtra1', [profileExtra1Abi])
  add(pick(contracts.gardeningSchoolNft, chainId), 'gardeningSchoolNft', [gardeningSchoolNftAbi])
  add(pick(contracts.masterGardeningSchoolNft, chainId), 'masterGardeningSchoolNft', [masterGardeningSchoolNftAbi])
  add(pick(contracts.pointsRewardSchool, chainId), 'pointsRewardSchool', [pointsRewardSchoolAbi])
  add(pick(contracts.sharePlantswapLoveSchool, chainId), 'sharePlantswapLoveSchool', [sharePlantswapLoveSchooldAbi])
  add(pick(contracts.plant, chainId), 'plant', [plantAbi])
  add(ROUTER_ADDRESS.toLowerCase(), 'router', [routerAbi])

  const wbnb = WETH9[chainId as ChainId]?.address
  add(wbnb?.toLowerCase(), 'wbnb', [wethAbi])

  pools.forEach((pool) => {
    const sousChefs = pool.poolCategory === PoolCategory.BINANCE ? [sousChefBnbAbi] : [sousChefAbi, sousChefV2Abi]
    add(pick(pool.contractAddress, chainId), `pool ${pool.sousId}`, sousChefs)
  })

  verticalGardens.forEach((garden) => {
    add(pick(garden.verticalGardenContractAddress, chainId), `verticalGarden ${garden.vgId}`, [verticalGardensAbi])
  })

  return entries
}

const toJson = (value: unknown): unknown => {
  if (typeof value === 'bigint') return value.toString()
  if (Array.isArray(value)) return value.map(toJson)
  return value
}

/**
 * Decodes the contract, function name and arguments of a transaction from its calldata.
 * Never throws: an unknown contract or an undecodable call gives nulls for the parts it
 * cannot resolve, and the transaction is still logged.
 */
export const decodeCall = (
  to: string | null | undefined,
  data: string | null | undefined,
  chainId: number,
): DecodedCall => {
  if (!to) return { contractAddress: null, contractName: null, action: null, params: null }

  const address = to.toLowerCase()
  const known = registry(chainId).find((entry) => entry.address === address)
  const candidates = known ? [...known.abis] : []
  candidates.push(...toInterfaces([erc20Abi]))

  const result: DecodedCall = {
    contractAddress: address,
    contractName: known?.name ?? null,
    action: null,
    params: null,
  }

  if (!data || data === '0x') return result

  for (const iface of candidates) {
    try {
      const parsed = iface.parseTransaction({ data })
      if (parsed) {
        result.action = parsed.name
        result.params = Object.fromEntries(
          parsed.fragment.inputs.map((input, index) => [input.name || `arg${index}`, toJson(parsed.args[index])]),
        )
        return result
      }
    } catch {
      // This ABI has the selector but the arguments do not decode: try the next one.
    }
  }

  return result
}
