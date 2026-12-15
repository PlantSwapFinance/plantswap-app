import React, { useState } from 'react'
import styled from 'styled-components'
import { formatUnits } from 'ethers'
import { Button, Flex, Input, Text } from '@plantswap/uikit'

export const formatToken = (amount: bigint, decimals = 18) =>
  Number(formatUnits(amount, decimals)).toLocaleString(undefined, { maximumFractionDigits: 6 })

export const formatDate = (timestamp: bigint) =>
  timestamp === 0n ? '—' : new Date(Number(timestamp) * 1000).toLocaleString()

export const shortAddress = (address: string) => `${address.slice(0, 6)}…${address.slice(-4)}`

/** One setting: its name, its current value, and the inputs and buttons that change it. */
export const ControlRow: React.FC<{
  label: string
  current?: React.ReactNode
  hint?: string
  children?: React.ReactNode
}> = ({ label, current, hint, children }) => (
  <Row>
    <Flex flexDirection="column" style={{ minWidth: '220px', flex: 1 }}>
      <Text bold>{label}</Text>
      {current !== undefined && <Text color="textSubtle">{current}</Text>}
      {hint && (
        <Text color="textSubtle" small>
          {hint}
        </Text>
      )}
    </Flex>
    <Flex flexWrap="wrap" alignItems="center" style={{ gap: '8px', flex: 1, justifyContent: 'flex-end' }}>
      {children}
    </Flex>
  </Row>
)

/** A text input and the button that submits it. `validate` returns an error message, or null when the value is good. */
export const InputAction: React.FC<{
  placeholder: string
  buttonLabel: string
  disabled?: boolean
  isLoading?: boolean
  validate?: (value: string) => string | null
  onSubmit: (value: string) => Promise<boolean> | void
  inputType?: string
}> = ({ placeholder, buttonLabel, disabled, isLoading, validate, onSubmit, inputType = 'text' }) => {
  const [value, setValue] = useState('')
  const validation = value && validate ? validate(value) : null
  return (
    <Flex flexDirection="column" style={{ gap: '4px', minWidth: '260px' }}>
      <Flex style={{ gap: '8px' }}>
        <Input
          type={inputType}
          scale="sm"
          value={value}
          placeholder={placeholder}
          isWarning={Boolean(validation)}
          onChange={(e) => setValue(e.target.value.trim())}
        />
        <Button
          scale="sm"
          disabled={disabled || !value || Boolean(validation)}
          isLoading={isLoading}
          onClick={async () => {
            if ((await onSubmit(value)) !== false) setValue('')
          }}
        >
          {buttonLabel}
        </Button>
      </Flex>
      {validation && (
        <Text color="failure" small>
          {validation}
        </Text>
      )}
    </Flex>
  )
}

export const SectionTitle = styled(Text).attrs({ bold: true })`
  font-size: 14px;
  letter-spacing: 1px;
  text-transform: uppercase;
  margin-top: 16px;
  color: ${({ theme }) => theme.colors.secondary};
`

const Row = styled(Flex)`
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid ${({ theme }) => theme.colors.cardBorder};
`
