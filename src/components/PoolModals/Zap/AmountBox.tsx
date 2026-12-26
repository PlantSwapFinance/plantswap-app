import type { ReactNode } from 'react'
import styled from 'styled-components'
import type { Currency, CurrencyAmount } from '@pancakeswap/sdk'
import { Button, Flex, Text } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import { Input as NumericalInput } from 'components/CurrencyInputPanel/NumericalInput'

const Box = styled.div`
  background-color: ${({ theme }) => theme.colors.input};
  border-radius: 16px;
  box-shadow: ${({ theme }) => theme.shadows.inset};
  padding: 8px 16px;
`

interface AmountBoxProps {
  label: string
  inputClassName: string
  value: string
  onUserInput: (value: string) => void
  balance?: CurrencyAmount<Currency>
  /** What of the balance can be spent. BNB keeps some for fees. */
  max?: CurrencyAmount<Currency>
  disabled: boolean
  /** The token, or the button that selects it. */
  children: ReactNode
}

/** An amount of one token to pay with, with the balance and a button to use all of it. */
const AmountBox = ({ label, inputClassName, value, onUserInput, balance, max, disabled, children }: AmountBoxProps) => {
  const { t } = useTranslation()
  return (
    <Box>
      <Flex justifyContent="space-between" alignItems="center" mb="4px">
        <Text fontSize="14px">{label}</Text>
        <Text fontSize="14px" color="textSubtle">
          {t('Balance: %balance%', { balance: balance?.toSignificant(6) ?? '0' })}
        </Text>
      </Flex>
      <Flex alignItems="center">
        <NumericalInput className={inputClassName} value={value} onUserInput={onUserInput} disabled={disabled} />
        {max?.greaterThan(0) && (
          <Button scale="sm" variant="text" onClick={() => onUserInput(max.toExact())} disabled={disabled}>
            {t('Max')}
          </Button>
        )}
        {children}
      </Flex>
    </Box>
  )
}

export default AmountBox
