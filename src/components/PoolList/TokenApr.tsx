import React from 'react'
import { CalculateIcon, Flex, IconButton, Skeleton, Text, TooltipText, useModal, useTooltip } from '@plantswap/uikit'
import { Token } from 'config/constants/types'
import { useTranslation } from 'contexts/Localization'
import ApyCalculatorModal from 'components/ApyCalculatorModal'
import Balance from 'components/Balance'
import { getAddress } from 'utils/addressHelpers'

interface AprValueProps {
  /** In percent. */
  apr: number
  isFinished: boolean
  /** The APR is not known yet. */
  isLoading?: boolean
  bold?: boolean
  onClick?: (event: React.MouseEvent<HTMLElement>) => void
  /** Stands after the number, such as a button or a question mark. */
  children?: React.ReactNode
}

export const AprValue: React.FC<AprValueProps> = ({ apr, isFinished, isLoading, bold, onClick, children }) => (
  <Flex alignItems="center" justifyContent="space-between">
    {isLoading && !isFinished ? (
      <Skeleton width="80px" height="16px" />
    ) : (
      <>
        <Balance
          onClick={onClick}
          fontSize="16px"
          bold={bold}
          isDisabled={isFinished}
          value={isFinished ? 0 : apr}
          decimals={2}
          unit="%"
        />
        {children}
      </>
    )}
  </Flex>
)

export interface TokenAprProps extends Pick<AprValueProps, 'apr' | 'isFinished' | 'isLoading' | 'bold'> {
  /** The token the APR is paid in, and its price in USD. */
  token: Token
  tokenPrice: number
  /** The token the calculator offers to buy. */
  buyToken: Token
  showIcon?: boolean
  /** What the calculator compounds. Only differs from `apr` where that already includes compounding. */
  baseApr?: number
  roundingDecimals?: number
  /** Times a day. */
  compoundFrequency?: number
  performanceFee?: number
}

/** An APR that opens the ROI calculator. */
const TokenApr: React.FC<TokenAprProps> = ({
  apr,
  isFinished,
  isLoading,
  bold,
  token,
  tokenPrice,
  buyToken,
  showIcon = true,
  baseApr = apr,
  roundingDecimals = 2,
  compoundFrequency = 1,
  performanceFee = 0,
}) => {
  const { t } = useTranslation()
  const [onPresentCalculator] = useModal(
    <ApyCalculatorModal
      tokenPrice={tokenPrice}
      apr={baseApr}
      linkLabel={t('Get %symbol%', { symbol: buyToken.symbol })}
      linkHref={buyToken.address ? `/swap?outputCurrency=${getAddress(buyToken.address)}` : '/swap'}
      earningTokenSymbol={token.symbol}
      roundingDecimals={roundingDecimals}
      compoundFrequency={compoundFrequency}
      performanceFee={performanceFee}
    />,
  )

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    // In the table a click on the row opens it.
    event.stopPropagation()
    onPresentCalculator()
  }

  return (
    <AprValue apr={apr} isFinished={isFinished} isLoading={isLoading} bold={bold} onClick={handleClick}>
      {!isFinished && showIcon && (
        <IconButton
          onClick={handleClick}
          variant="text"
          scale="sm"
          width="20px"
          height="20px"
          ml="4px"
          title={t('ROI')}
        >
          <CalculateIcon color="textSubtle" width="18px" />
        </IconButton>
      )}
    </AprValue>
  )
}

interface AprRowProps {
  label: string
  tooltip?: string
  children: React.ReactNode
}

/** The APR line of a card. */
export const AprRow: React.FC<AprRowProps> = ({ label, tooltip: tooltipText, children }) => {
  const { targetRef, tooltip, tooltipVisible } = useTooltip(tooltipText, { placement: 'bottom-start' })

  return (
    <Flex alignItems="center" justifyContent="space-between" minHeight="32px">
      {tooltipVisible && tooltip}
      {tooltipText ? <TooltipText ref={targetRef}>{label}:</TooltipText> : <Text>{label}:</Text>}
      {children}
    </Flex>
  )
}

export default TokenApr
