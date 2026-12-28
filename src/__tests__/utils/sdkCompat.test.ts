import 'utils/sdkCompat'
import { ChainId, CurrencyAmount, Pair, WNATIVE } from '@pancakeswap/sdk'
import { PLANT } from 'config/constants/tokens'

const wbnb = WNATIVE[ChainId.BSC]
const plant = PLANT[ChainId.BSC]

describe('sdkCompat', () => {
  it('gives .raw and .token to an amount', () => {
    const amount = CurrencyAmount.fromRawAmount(wbnb, 10n) as any
    expect(amount.raw).toBe(10n)
    expect(amount.token).toBe(wbnb)
  })

  // The second amount of the add liquidity form is one. Without .raw, Supply failed before the wallet opened.
  it('gives them to an amount quoted by a price', () => {
    const pair = new Pair(CurrencyAmount.fromRawAmount(wbnb, 1000n), CurrencyAmount.fromRawAmount(plant, 5000n))
    const quoted = pair.priceOf(wbnb).quote(CurrencyAmount.fromRawAmount(wbnb, 10n)) as any
    expect(quoted.raw).toBe(50n)
    expect(quoted.token.address).toBe(plant.address)
  })
})
