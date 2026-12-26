import { ChainId, WNATIVE } from '@pancakeswap/sdk'
import { abi as routerAbi } from '@uniswap/v2-periphery/build/IUniswapV2Router02.json'
import { Interface } from 'ethers'
import wethAbi from 'config/abi/weth.json'
import { ROUTER_ADDRESS } from 'config/constants'
import { ETH } from 'config/constants/tokens'
import { decodeCall } from 'state/transactions/decode'

const weth = new Interface(wethAbi)
const wbnb = WNATIVE[ChainId.BSC].address

describe('decodeCall for WBNB', () => {
  it('names a wrap', () => {
    expect(decodeCall(wbnb, weth.encodeFunctionData('deposit'), ChainId.BSC)).toEqual({
      contractAddress: wbnb.toLowerCase(),
      contractName: 'wbnb',
      action: 'deposit',
      params: {},
    })
  })

  it('names an unwrap and its amount', () => {
    const call = decodeCall(wbnb, weth.encodeFunctionData('withdraw', [5n]), ChainId.BSC)
    expect(call.contractName).toBe('wbnb')
    expect(call.action).toBe('withdraw')
    expect(Object.values(call.params ?? {})).toEqual(['5'])
  })

  it('does not take bridged ETH for WBNB', () => {
    expect(decodeCall(ETH.address, '0x', ChainId.BSC).contractName).toBeNull()
  })
})

// Encoded with the router's own ABI, so a wrong signature in decode.ts fails here.
const router = new Interface(routerAbi)

describe('decodeCall for liquidity removals', () => {
  it.each([
    'removeLiquidityWithPermit',
    'removeLiquidityETHWithPermit',
    'removeLiquidityETHSupportingFeeOnTransferTokens',
    'removeLiquidityETHWithPermitSupportingFeeOnTransferTokens',
  ])('names %s and its arguments', (name) => {
    const { inputs } = router.getFunction(name)!
    const args = inputs.map(({ type }, index) => {
      if (type === 'address') return ETH.address
      if (type === 'bool') return true
      if (type === 'bytes32') return `0x${'11'.repeat(32)}`
      return BigInt(index)
    })

    const call = decodeCall(ROUTER_ADDRESS, router.encodeFunctionData(name, args), ChainId.BSC)

    expect(call.contractName).toBe('router')
    expect(call.action).toBe(name)
    expect(Object.keys(call.params ?? {})).toEqual(inputs.map((input) => input.name))
    expect(call.params?.liquidity).toBeDefined()
  })
})
