import React from 'react'
import styled from 'styled-components'
import { Radio, Skeleton, Text } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import useLoader from 'hooks/useLoader'
import type { FieldOption } from '../entities/types'
import LoadError from './LoadError'

interface ChoiceFieldProps {
  name: string
  label: string
  value: string
  onChange: (value: string) => void
}

/** A form field picked from a short list. */
export const ChoiceField: React.FC<ChoiceFieldProps & { options: FieldOption[] }> = ({
  name,
  label,
  value,
  onChange,
  options,
}) => {
  const { t } = useTranslation()

  return (
    <Choices role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <Choice key={option.value}>
          <Radio
            scale="sm"
            name={name}
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
          />
          <Text color="textSubtle">{t(option.label)}</Text>
        </Choice>
      ))}
    </Choices>
  )
}

/** A `ChoiceField` whose options are read from the API. */
export const LoadedChoiceField: React.FC<ChoiceFieldProps & { load: () => Promise<FieldOption[]> }> = ({
  load,
  ...props
}) => {
  const { data: options, failed, reload } = useLoader(load)

  if (failed) return <LoadError onRetry={reload} />
  if (!options) return <Skeleton height="48px" />
  return <ChoiceField {...props} options={options} />
}

const Choices = styled.div`
  border: 2px solid ${({ theme }) => theme.colors.input};
  border-radius: 25px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px 24px;
  max-height: 240px;
  min-height: 48px;
  overflow-y: auto;
  padding: 8px 16px;
`

const Choice = styled.label`
  align-items: center;
  cursor: pointer;
  display: flex;
  gap: 8px;
`
