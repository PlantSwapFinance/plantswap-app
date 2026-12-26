import React from 'react'
import BigNumber from 'bignumber.js'
import { Heading, Text } from '@plantswap/uikit'
import { Token } from 'config/constants/types'
import Balance from 'components/Balance'
import { getBalanceNumber, toSafeBigNumber } from 'utils/formatBalance'

interface EarningsAmountProps {
  earnings: BigNumber | undefined
  token: Token | undefined
  /** In USD. Missing until it has been fetched, and for tokens that have none. */
  tokenPrice: number | BigNumber | undefined
}

/** Pending rewards with their value in USD. */
const EarningsAmount: React.FC<EarningsAmountProps> = ({ earnings, token, tokenPrice }) => {
  const amount = toSafeBigNumber(earnings)
  const price = toSafeBigNumber(tokenPrice)
  const decimals = token?.decimals ?? 18

  if (!amount.gt(0)) {
    return (
      <>
        <Heading color="textDisabled">0</Heading>
        <Text fontSize="12px" color="textDisabled">
          0 USD
        </Text>
      </>
    )
  }

  return (
    <>
      <Balance lineHeight="1" bold fontSize="20px" decimals={5} value={getBalanceNumber(amount, decimals)} />
      {price.gt(0) && (
        <Balance
          display="inline"
          fontSize="12px"
          color="textSubtle"
          decimals={2}
          prefix="~"
          value={getBalanceNumber(amount.times(price), decimals)}
          unit=" USD"
        />
      )}
    </>
  )
}

export default EarningsAmount
