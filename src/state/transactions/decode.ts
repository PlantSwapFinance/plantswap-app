import { ChainId, WNATIVE } from '@pancakeswap/sdk'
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

// Fixed price sale: the Purchased event (topic0 0xa326259e…, two indexed topics: buyer and paymentToken).
const fixedPriceSaleAbi = [
  'event Purchased(address indexed buyer, address indexed paymentToken, uint256 tokenAmount, uint256 paid)',
]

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
  'function removeLiquidityWithPermit(address tokenA, address tokenB, uint256 liquidity, uint256 amountAMin, uint256 amountBMin, address to, uint256 deadline, bool approveMax, uint8 v, bytes32 r, bytes32 s)',
  'function removeLiquidityETHWithPermit(address token, uint256 liquidity, uint256 amountTokenMin, uint256 amountETHMin, address to, uint256 deadline, bool approveMax, uint8 v, bytes32 r, bytes32 s)',
  'function removeLiquidityETHSupportingFeeOnTransferTokens(address token, uint256 liquidity, uint256 amountTokenMin, uint256 amountETHMin, address to, uint256 deadline)',
  'function removeLiquidityETHWithPermitSupportingFeeOnTransferTokens(address token, uint256 liquidity, uint256 amountTokenMin, uint256 amountETHMin, address to, uint256 deadline, bool approveMax, uint8 v, bytes32 r, bytes32 s)',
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
  add(pick(contracts.plantswapFixedPriceSale, chainId), 'fixed price sale', [fixedPriceSaleAbi])
  add(ROUTER_ADDRESS.toLowerCase(), 'router', [routerAbi])

  const wbnb = WNATIVE[chainId as ChainId]?.address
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

// Named arguments of a decoded call or event, JSON-safe (bigints become strings).
const namedArgs = (inputs: readonly { name: string }[], args: readonly unknown[]): Record<string, unknown> =>
  Object.fromEntries(inputs.map((input, index) => [input.name || `arg${index}`, toJson(args[index])]))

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
        result.params = namedArgs(parsed.fragment.inputs, parsed.args)
        return result
      }
    } catch {
      // This ABI has the selector but the arguments do not decode: try the next one.
    }
  }

  return result
}

export interface DecodedEvent {
  logIndex: number
  contractAddress: string // lowercase
  contractName: string | null
  eventName: string // 'unknown' when no known ABI has the event
  args: Record<string, unknown>
}

export interface RawLog {
  index: number
  address: string
  topics: readonly string[]
  data: string
}

/**
 * Decodes every log of a transaction. A log from a known contract is decoded with that contract's ABIs,
 * then with the ERC20 ABI (Transfer, Approval). A log nobody can decode is kept as 'unknown' with its
 * raw topics and data, so no event is lost. Never throws.
 */
export const decodeEvents = (logs: readonly RawLog[], chainId: number): DecodedEvent[] => {
  const entries = registry(chainId)
  return logs.map((log) => {
    const contractAddress = log.address.toLowerCase()
    const known = entries.find((entry) => entry.address === contractAddress)
    const candidates = [...(known?.abis ?? []), ...toInterfaces([erc20Abi])]

    for (const iface of candidates) {
      try {
        const parsed = iface.parseLog({ topics: [...log.topics], data: log.data })
        if (parsed) {
          return {
            logIndex: log.index,
            contractAddress,
            contractName: known?.name ?? null,
            eventName: parsed.name,
            args: namedArgs(parsed.fragment.inputs, parsed.args),
          }
        }
      } catch {
        // This ABI has the topic but the data does not decode: try the next one.
      }
    }

    return {
      logIndex: log.index,
      contractAddress,
      contractName: known?.name ?? null,
      eventName: 'unknown',
      args: { topics: [...log.topics], data: log.data },
    }
  })
}
