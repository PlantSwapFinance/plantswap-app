import { ChainId, CurrencyAmount, Token } from '@pancakeswap/sdk'
import { Interface, Signer } from 'ethers'
import { DEVELOPMENT_FUND_WALLET } from 'config/constants/fundWallets'
import { Ether } from 'constants/ether'
import { sendDonation } from 'utils/sendDonation'

const DONOR = '0x1111111111111111111111111111111111111111'
const PLANT = new Token(ChainId.BSC, '0x58BA5Bd8872ec18BD360a9592149daed2fC57c69', 18, 'PLANT')
const erc20 = new Interface(['function transfer(address to, uint256 amount)'])

const mockSigner = (estimateGas = async () => 50000n) => {
  const sent = []
  const signer = {
    provider: null,
    getAddress: async () => DONOR,
    resolveName: async (name: string) => name,
    estimateGas,
    sendTransaction: async (tx) => {
      sent.push(tx)
      return { hash: '0xabc' }
    },
  }
  return { signer: signer as unknown as Signer, sent }
}

describe('sendDonation', () => {
  it('sends BNB to the recipient as value', async () => {
    const { signer, sent } = mockSigner()
    await sendDonation(signer, CurrencyAmount.fromRawAmount(Ether, '1000'), DEVELOPMENT_FUND_WALLET)
    expect(sent).toEqual([{ to: DEVELOPMENT_FUND_WALLET, value: 1000n }])
  })

  it('transfers a token to the recipient, without sending BNB', async () => {
    const { signer, sent } = mockSigner()
    await sendDonation(signer, CurrencyAmount.fromRawAmount(PLANT, '2500'), DEVELOPMENT_FUND_WALLET)
    expect(sent).toHaveLength(1)
    expect(sent[0].to).toBe(PLANT.address)
    expect(sent[0].value ?? 0n).toBe(0n)
    const [to, amount] = erc20.decodeFunctionData('transfer', sent[0].data)
    expect(to).toBe(DEVELOPMENT_FUND_WALLET)
    expect(amount).toBe(2500n)
  })

  it('sends nothing when the token transfer would revert', async () => {
    const { signer, sent } = mockSigner(async () => {
      throw new Error('execution reverted')
    })
    await expect(
      sendDonation(signer, CurrencyAmount.fromRawAmount(PLANT, '2500'), DEVELOPMENT_FUND_WALLET),
    ).rejects.toThrow('execution reverted')
    expect(sent).toHaveLength(0)
  })
})
