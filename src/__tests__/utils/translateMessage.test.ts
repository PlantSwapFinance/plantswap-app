import translateMessage from 'utils/translateMessage'

/** Shows which template was found, and with which values. */
const t = (key: string, data?: Record<string, string | number>) => (data ? `${key} ${JSON.stringify(data)}` : key)

describe('translateMessage', () => {
  it.each([
    ['Approve CAKE', 'Approve %symbol% {"symbol":"CAKE"}'],
    ['Approve 1,250.5 CAKE', 'Approve %amount% %symbol% {"amount":"1,250.5","symbol":"CAKE"}'],
    ['Stake 12 PLANT-BNB LP', 'Stake %amount% %symbol% {"amount":"12","symbol":"PLANT-BNB LP"}'],
    ['Stake PLANT-BNB LP', 'Stake %symbol% {"symbol":"PLANT-BNB LP"}'],
    ['Stake 5 CAKE in Vertical Garden', 'Stake %amount% %symbol% in Vertical Garden {"amount":"5","symbol":"CAKE"}'],
    [
      'Swap 0.1 BNB for 200 PLANT',
      'Swap %amountIn% %symbolIn% for %amountOut% %symbolOut% {"amountIn":"0.1","symbolIn":"BNB","amountOut":"200","symbolOut":"PLANT"}',
    ],
    [
      'Swap 0.1 BNB for 200 PLANT to 0x12...34',
      'Swap %amountIn% %symbolIn% for %amountOut% %symbolOut% to %recipient% {"amountIn":"0.1","symbolIn":"BNB","amountOut":"200","symbolOut":"PLANT","recipient":"0x12...34"}',
    ],
    ['Swap BNB for PLANT', 'Swap %symbolIn% for %symbolOut% {"symbolIn":"BNB","symbolOut":"PLANT"}'],
    ['Swap failed: no gas\nleft', 'Swap failed: %reason% {"reason":"no gas\\nleft"}'],
    ['Insufficient BNB balance', 'Insufficient %symbol% balance {"symbol":"BNB"}'],
  ])('recognises "%s"', (message, expected) => {
    expect(translateMessage(t, message)).toBe(expected)
  })

  it('looks up a text without values as it is', () => {
    expect(translateMessage((key) => key, 'Enter an amount')).toBe('Enter an amount')
    expect(translateMessage((key) => key, 'Something nobody wrote a template for')).toBe(
      'Something nobody wrote a template for',
    )
  })
})
