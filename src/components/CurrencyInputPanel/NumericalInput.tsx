import { memo } from 'react'
import styled from 'styled-components'
import { useTranslation } from 'contexts/Localization'
import { escapeRegExp } from '../../utils'

/** A bare text field for a number, for the panels that draw their own box around it. */
export const NumberField = styled.input.attrs({
  type: 'text',
  autoComplete: 'off',
  autoCorrect: 'off',
  pattern: '^[0-9]*[.,]?[0-9]*$',
  minLength: 1,
  maxLength: 79,
  spellCheck: 'false',
})`
  color: ${({ theme }) => theme.colors.text};
  width: 0;
  position: relative;
  font-weight: 500;
  outline: none;
  border: none;
  flex: 1 1 auto;
  background-color: transparent;
  font-size: 16px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  padding: 0px;
  -webkit-appearance: textfield;

  ::-webkit-search-decoration {
    -webkit-appearance: none;
  }

  [type='number'] {
    -moz-appearance: textfield;
  }

  ::-webkit-outer-spin-button,
  ::-webkit-inner-spin-button {
    -webkit-appearance: none;
  }

  ::placeholder {
    color: ${({ theme }) => theme.colors.textSubtle};
  }
`

const inputRegex = RegExp(`^\\d*(?:\\\\[.])?\\d*$`) // match escaped "." characters via in a non-capturing group

interface NumericalInputProps {
  value: string | number
  onUserInput: (input: string) => void
  className?: string
  disabled?: boolean
}

export const Input = memo(function InnerInput({ value, onUserInput, className, disabled }: NumericalInputProps) {
  const { t } = useTranslation()

  const enforcer = (nextUserInput: string) => {
    if (nextUserInput === '' || inputRegex.test(escapeRegExp(nextUserInput))) {
      onUserInput(nextUserInput)
    }
  }

  return (
    <NumberField
      className={className}
      disabled={disabled}
      value={value}
      onChange={(event) => {
        // replace commas with periods, because we exclusively uses period as the decimal separator
        enforcer(event.target.value.replace(/,/g, '.'))
      }}
      inputMode="decimal"
      title={t('Token Amount')}
      placeholder="0.0"
    />
  )
})
