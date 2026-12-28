import { ChainId, WNATIVE } from '@pancakeswap/sdk'
import { Interface } from 'ethers'
import wethAbi from 'config/abi/weth.json'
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
