import React, { useId } from 'react'
import { Box, Input, Text } from '@plantswap/uikit'

interface NumberFieldProps {
  label: string
  value: string
  onChange: (value: string) => void
  min?: number
}

const NumberField: React.FC<NumberFieldProps> = ({ label, value, onChange, min }) => {
  const id = useId()
  return (
    <Box>
      <Text as="label" htmlFor={id} display="block" fontSize="14px" color="textSubtle" mb="4px">
        {label}
      </Text>
      <Input
        id={id}
        type="number"
        inputMode="decimal"
        step="any"
        min={min}
        value={value}
        onChange={(event: React.ChangeEvent<HTMLInputElement>) => onChange(event.target.value)}
      />
    </Box>
  )
}

export default NumberField
