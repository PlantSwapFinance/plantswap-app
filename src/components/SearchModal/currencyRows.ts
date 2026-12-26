import type { Currency, Token } from '@pancakeswap/sdk'
import { Ether } from 'constants/ether'

interface CurrencyRows {
  /** Tokens from the active lists, in the order to show them. */
  currencies: Currency[]
  /** Matches from the inactive lists, which have to be imported first. */
  inactiveTokens: Token[]
  showETH: boolean
}

/** The rows of the token list. The `undefined` one is the divider over the tokens from inactive lists. */
export const getCurrencyRows = ({ currencies, inactiveTokens, showETH }: CurrencyRows): (Currency | undefined)[] => [
  ...(showETH ? [Ether] : []),
  ...currencies,
  ...(inactiveTokens.length > 0 ? [undefined, ...inactiveTokens] : []),
]
