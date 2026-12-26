import React, { useState } from 'react'
import styled from 'styled-components'
import { Button, Flex, Input, Text } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import type { OwnerControls } from './useOwnerCalls'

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

/** The button of one owner call: it loads while its call is sent, and waits while another one is. */
export const CallButton: React.FC<{
  controls: Pick<OwnerControls, 'pending' | 'disabled'>
  callKey: string
  variant?: 'primary' | 'secondary' | 'danger'
  disabled?: boolean
  onClick: () => void
  children: React.ReactNode
}> = ({ controls, callKey, disabled, ...props }) => (
  <Button scale="sm" disabled={controls.disabled || disabled} isLoading={controls.pending === callKey} {...props} />
)

/**
 * A setting changed by typing its new value. `validate` returns an error message, or null when the value is good.
 * The input is cleared once `onSubmit` resolves to true.
 */
export const InputSetting: React.FC<{
  controls: OwnerControls
  callKey: string
  label: string
  current?: React.ReactNode
  hint?: string
  placeholder: string
  buttonLabel: string
  validate: (value: string) => string | null
  onSubmit: (value: string) => Promise<boolean>
}> = ({ controls, callKey, label, current, hint, placeholder, buttonLabel, validate, onSubmit }) => {
  const { t } = useTranslation()
  const [value, setValue] = useState('')
  const error = value ? validate(value) : null
  return (
    <ControlRow label={label} current={current} hint={hint}>
      <Flex flexDirection="column" style={{ gap: '4px', minWidth: '260px' }}>
        <Flex style={{ gap: '8px' }}>
          <Input
            scale="sm"
            value={value}
            placeholder={placeholder}
            aria-label={label}
            isWarning={Boolean(error)}
            onChange={(e) => setValue(e.target.value.trim())}
          />
          <CallButton
            controls={controls}
            callKey={callKey}
            disabled={!value || Boolean(error)}
            onClick={async () => {
              if (await onSubmit(value)) setValue('')
            }}
          >
            {buttonLabel}
          </CallButton>
        </Flex>
        {error && (
          <Text color="failure" small>
            {t(error)}
          </Text>
        )}
      </Flex>
    </ControlRow>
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
