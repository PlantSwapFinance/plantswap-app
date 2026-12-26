import { ChainId, CurrencyAmount, Token } from '@pancakeswap/sdk'
import { Ether } from 'constants/ether'
import { getCurrencyRows } from 'components/SearchModal/currencyRows'
import { filterTokens, sortTokensByQuery } from 'components/SearchModal/filtering'
import { getTokenComparator } from 'components/SearchModal/sorting'

const token = (index: number, symbol?: string, name?: string) =>
  new Token(ChainId.BSC, `0x${index.toString().padStart(40, '0')}`, 18, symbol as string, name)

const plant = token(1, 'PLANT', 'Plant Token')
const cake = token(2, 'CAKE', 'Cake')
const plantLp = token(3, 'PLANT-LP', 'Plant LP')
const nameless = token(4)

describe('getCurrencyRows', () => {
  it('puts the divider after every active token, also when BNB is on top', () => {
    const rows = getCurrencyRows({ currencies: [plant, cake], inactiveTokens: [plantLp], showETH: true })
    expect(rows).toEqual([Ether, plant, cake, undefined, plantLp])
  })

  it('has no divider without tokens from inactive lists', () => {
    expect(getCurrencyRows({ currencies: [plant], inactiveTokens: [], showETH: false })).toEqual([plant])
  })
})

describe('getTokenComparator', () => {
  it('sorts by balance, then by symbol, and tokens without a symbol last', () => {
    const sort = getTokenComparator({
      [plantLp.address]: CurrencyAmount.fromRawAmount(plantLp, 5n),
      [plant.address]: CurrencyAmount.fromRawAmount(plant, 0n),
    })
    expect([nameless, plant, cake, plantLp].sort(sort)).toEqual([plantLp, cake, plant, nameless])
  })
})

describe('filterTokens and sortTokensByQuery', () => {
  it('finds by symbol, name and address', () => {
    expect(filterTokens([plant, cake, plantLp], 'plant')).toEqual([plant, plantLp])
    expect(filterTokens([plant, cake], 'Cake')).toEqual([cake])
    expect(filterTokens([plant, cake], cake.address)).toEqual([cake])
  })

  it('puts an exact symbol first and keeps the order of the rest', () => {
    expect(sortTokensByQuery([cake, plantLp, plant], 'plant')).toEqual([plant, plantLp, cake])
    expect(sortTokensByQuery([cake, plant], '')).toEqual([cake, plant])
  })
})
