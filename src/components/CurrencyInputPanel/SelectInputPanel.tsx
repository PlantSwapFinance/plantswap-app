import type { ReactNode } from 'react'
import { Button, ChevronDownIcon, Flex, Text } from '@plantswap/uikit'
import styled from 'styled-components'
import { RowBetween } from '../Layout/Row'

const InputRow = styled.div<{ $fixed: boolean }>`
  display: flex;
  flex-flow: row nowrap;
  align-items: center;
  padding: ${({ $fixed }) => ($fixed ? '0.75rem 0.5rem 0.75rem 1rem' : '0.75rem 0.75rem 0.75rem 1rem')};
`
const SelectButton = styled(Button).attrs({ variant: 'text', scale: 'sm' })`
  padding: 0 0.5rem;
`
const LabelRow = styled.div`
  display: flex;
  flex-flow: row nowrap;
  align-items: center;
  color: ${({ theme }) => theme.colors.text};
  font-size: 0.75rem;
  line-height: 1rem;
  padding: 0.75rem 1rem 0 1rem;
`
const InputPanel = styled.div`
  display: flex;
  flex-flow: column nowrap;
  position: relative;
  border-radius: 20px;
  background-color: ${({ theme }) => theme.colors.background};
  z-index: 1;
`
const Container = styled.div`
  border-radius: 16px;
  background-color: ${({ theme }) => theme.colors.input};
  box-shadow: ${({ theme }) => theme.shadows.inset};
`

interface SelectInputPanelProps {
  id: string
  label: string
  /** Shown across from the label, such as a balance. */
  labelAside?: ReactNode
  /** The field and what belongs to it. */
  input: ReactNode
  /** Opens the list to select from. Leave it out when the selection is fixed. */
  onSelect?: () => void
  /** What is selected, on the button. */
  children: ReactNode
}

/** A field with a button beside it that selects what the field is about: a token or an NFT. */
const SelectInputPanel = ({ id, label, labelAside, input, onSelect, children }: SelectInputPanelProps) => (
  <InputPanel id={id}>
    <Container>
      <LabelRow>
        <RowBetween>
          <Text fontSize="14px">{label}</Text>
          {labelAside}
        </RowBetween>
      </LabelRow>
      <InputRow $fixed={!onSelect}>
        {input}
        <SelectButton className="open-currency-select-button" onClick={onSelect}>
          <Flex alignItems="center" justifyContent="space-between">
            {children}
            {onSelect && <ChevronDownIcon />}
          </Flex>
        </SelectButton>
      </InputRow>
    </Container>
  </InputPanel>
)

export default SelectInputPanel
