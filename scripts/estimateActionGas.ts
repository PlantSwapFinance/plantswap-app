/**
 * Gas used by the main PlantSwap actions, for src/config/content/snapshot.json.
 *
 * Each figure is one eth_estimateGas call against the live contracts. State overrides give a
 * made-up account the balances and approvals it needs, so nothing is sent and no key is involved.
 * The storage slots below belong to the PLANT, PancakeSwap V2 pair and MasterGardener contracts.
 */

import { AbiCoder, Interface, JsonRpcProvider, keccak256, parseEther, toBeHex, toQuantity } from 'ethers'
import contracts from '../src/config/constants/contracts'
import farms from '../src/config/constants/farms'
import tokens from '../src/config/constants/tokens'

const ACCOUNT = '0x1111111111111111111111111111111111111234'
const PANCAKE_V2_ROUTER = '0x10ED43C718714eb63d5aA57B78B54704E256024E'
const PLANT = contracts.plant[56]
const MASTER_GARDENER = contracts.masterGardener[56]
const WBNB = tokens.wbnb.address[56]
const PLANT_GARDEN_PID = 0
const PLANT_BNB_PID = 4
const PLANT_BNB_LP = farms.find(({ pid }) => pid === PLANT_BNB_PID).lpAddresses[56]

const BALANCES_SLOT = 1
const ALLOWANCES_SLOT = 2
const USER_INFO_SLOT = 7

const coder = AbiCoder.defaultAbiCoder()
const word = (value: bigint) => toBeHex(value, 32)
const MAX_WORD = `0x${'f'.repeat(64)}`
const AMOUNT = parseEther('1')
const DEADLINE = 9_999_999_999

const slotOf = (keyType: 'address' | 'uint256', key: string | number, parent: string | number) =>
  keccak256(coder.encode([keyType, typeof parent === 'string' ? 'bytes32' : 'uint256'], [key, parent]))

const holdingAndApproved = (spender: string) => ({
  stateDiff: {
    [slotOf('address', ACCOUNT, BALANCES_SLOT)]: word(parseEther('1000')),
    [slotOf('address', spender, slotOf('address', ACCOUNT, ALLOWANCES_SLOT))]: MAX_WORD,
  },
})
const stakedInPlantGarden = {
  stateDiff: {
    [slotOf('address', ACCOUNT, slotOf('uint256', PLANT_GARDEN_PID, USER_INFO_SLOT))]: word(AMOUNT),
  },
}

const abi = new Interface([
  'function approve(address,uint256)',
  'function swapExactETHForTokens(uint256,address[],address,uint256) payable',
  'function swapExactTokensForETH(uint256,uint256,address[],address,uint256)',
  'function addLiquidityETH(address,uint256,uint256,uint256,address,uint256) payable',
  'function deposit(uint256,uint256)',
  'function withdraw(uint256,uint256)',
])

interface Action {
  id: string
  to: string
  method: string
  args: unknown[]
  value?: bigint
  state?: Record<string, unknown>
}

const ACTIONS: Action[] = [
  { id: 'approve', to: PLANT, method: 'approve', args: [MASTER_GARDENER, AMOUNT] },
  {
    id: 'swapFromBnb',
    to: PANCAKE_V2_ROUTER,
    method: 'swapExactETHForTokens',
    args: [0, [WBNB, PLANT], ACCOUNT, DEADLINE],
    value: parseEther('0.01'),
  },
  {
    id: 'swapToBnb',
    to: PANCAKE_V2_ROUTER,
    method: 'swapExactTokensForETH',
    args: [AMOUNT, 0, [PLANT, WBNB], ACCOUNT, DEADLINE],
    state: { [PLANT]: holdingAndApproved(PANCAKE_V2_ROUTER) },
  },
  {
    id: 'addLiquidity',
    to: PANCAKE_V2_ROUTER,
    method: 'addLiquidityETH',
    args: [PLANT, AMOUNT, 0, 0, ACCOUNT, DEADLINE],
    value: parseEther('0.01'),
    state: { [PLANT]: holdingAndApproved(PANCAKE_V2_ROUTER) },
  },
  {
    id: 'stakePlant',
    to: MASTER_GARDENER,
    method: 'deposit',
    args: [PLANT_GARDEN_PID, AMOUNT],
    state: { [PLANT]: holdingAndApproved(MASTER_GARDENER) },
  },
  {
    id: 'stakeLp',
    to: MASTER_GARDENER,
    method: 'deposit',
    args: [PLANT_BNB_PID, parseEther('0.001')],
    state: { [PLANT_BNB_LP]: holdingAndApproved(MASTER_GARDENER) },
  },
  {
    id: 'unstakePlant',
    to: MASTER_GARDENER,
    method: 'withdraw',
    args: [PLANT_GARDEN_PID, AMOUNT],
    state: { [MASTER_GARDENER]: stakedInPlantGarden },
  },
]

export const estimateActionGas = async (provider: JsonRpcProvider) => {
  const gasUsed: Record<string, number> = {}
  for (const { id, to, method, args, value = 0n, state = {} } of ACTIONS) {
    const estimate = await provider.send('eth_estimateGas', [
      { from: ACCOUNT, to, data: abi.encodeFunctionData(method, args), value: toQuantity(value) },
      'latest',
      { [ACCOUNT]: { balance: toQuantity(parseEther('10')) }, ...state },
    ])
    gasUsed[id] = Number(estimate)
  }
  return { gasPriceGwei: Number(await provider.send('eth_gasPrice', [])) / 1e9, gasUsed }
}
