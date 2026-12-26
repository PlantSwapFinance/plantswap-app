import React from 'react'
import styled from 'styled-components'
import { Box, Flex, Input, Text, Toggle } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import { PoolSettings, PoolSettingsErrors } from './poolSettings'

export const Label = styled.label`
  color: ${({ theme }) => theme.colors.text};
  display: block;
  font-size: 20px;
  font-weight: 600;
  margin-bottom: 8px;
`

export const FieldError: React.FC<{ error?: string }> = ({ error }) =>
  error ? (
    <Text color="failure" mt="8px" mb="4px">
      {error}
    </Text>
  ) : null

interface PoolSettingsFieldsProps {
  /** Keeps the ids of the inputs apart when several forms are open. */
  idPrefix: string
  settings: PoolSettings
  errors: PoolSettingsErrors
  onChange: (change: Partial<PoolSettings>) => void
  feeHint?: string
}

/** The settings the add and the edit form have in common. */
const PoolSettingsFields: React.FC<PoolSettingsFieldsProps> = ({ idPrefix, settings, errors, onChange, feeHint }) => {
  const { t } = useTranslation()

  return (
    <>
      <Box mb="16px">
        <Label htmlFor={`${idPrefix}-allocPoint`}>{t('Alloc points')}</Label>
        <Input
          id={`${idPrefix}-allocPoint`}
          type="number"
          min={0}
          value={settings.allocPoint}
          onChange={(event) => onChange({ allocPoint: event.currentTarget.value })}
          required
        />
        <FieldError error={errors.allocPoint} />
      </Box>
      <Box mb="16px">
        <Label htmlFor={`${idPrefix}-depositFeeBP`}>{t('Deposit fee (BP)')}</Label>
        {feeHint && (
          <Text as="p" color="textSubtle" fontSize="12px">
            {feeHint}
          </Text>
        )}
        <Input
          id={`${idPrefix}-depositFeeBP`}
          type="number"
          min={0}
          value={settings.depositFeeBP}
          onChange={(event) => onChange({ depositFeeBP: event.currentTarget.value })}
          required
        />
        <FieldError error={errors.depositFeeBP} />
      </Box>
      <Flex mb="16px" alignItems="center">
        <Label htmlFor={`${idPrefix}-withUpdate`} style={{ margin: '0 8px 0 0' }}>
          {t('With update')}
        </Label>
        <Toggle
          id={`${idPrefix}-withUpdate`}
          scale="sm"
          checked={settings.withUpdate}
          onChange={() => onChange({ withUpdate: !settings.withUpdate })}
        />
      </Flex>
    </>
  )
}

export default PoolSettingsFields
