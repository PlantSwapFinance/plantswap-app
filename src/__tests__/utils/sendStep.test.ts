import { TransactionReceipt } from 'ethers'
import { sendStep } from 'utils/sendStep'

const receipt = (status: number) => ({ status }) as TransactionReceipt

const setup = () => {
  const log: string[] = []
  return {
    log,
    handlers: {
      setState: (state: string) => log.push(state),
      onSuccess: () => log.push('onSuccess'),
      onError: () => log.push('onError'),
    },
  }
}

describe('sendStep', () => {
  const realError = console.error
  beforeEach(() => {
    console.error = () => undefined
  })
  afterEach(() => {
    console.error = realError
  })

  it('is loading from the click until the transaction is mined', async () => {
    const { log, handlers } = setup()
    let mine: (value: TransactionReceipt) => void
    const mined = new Promise<TransactionReceipt>((resolve) => {
      mine = resolve
    })
    const step = sendStep(async () => ({ wait: () => mined }), handlers)
    expect(log).toEqual(['loading'])

    mine(receipt(1))
    await step
    expect(log).toEqual(['loading', 'success', 'onSuccess'])
  })

  it('fails when the wallet refuses to sign', async () => {
    const { log, handlers } = setup()
    await sendStep(() => Promise.reject(new Error('user rejected')), handlers)
    expect(log).toEqual(['loading', 'fail', 'onError'])
  })

  it.each([
    ['throws', () => Promise.reject(new Error('reverted'))],
    ['answers with status 0', () => Promise.resolve(receipt(0))],
    ['has no receipt', () => Promise.resolve(null)],
  ])('fails when waiting for the transaction %s', async (_, wait) => {
    const { log, handlers } = setup()
    await sendStep(async () => ({ wait }), handlers)
    expect(log).toEqual(['loading', 'fail', 'onError'])
  })
})
