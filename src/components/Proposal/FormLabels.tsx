import React from 'react'
import { Box, Text } from '@plantswap/uikit'
import styled from 'styled-components'

const BaseLabel = styled.label`
  color: ${({ theme }) => theme.colors.text};
  display: block;
  font-weight: 600;
  margin-bottom: 8px;
`

export const Label = styled(BaseLabel)`
  font-size: 20px;
`

export const SecondaryLabel = styled(BaseLabel)`
  font-size: 12px;
  text-transform: uppercase;
`

/** The errors of a field, once the user has edited it. */
export const FormErrors: React.FC<{ errors?: string[]; isTouched?: boolean }> = ({ errors, isTouched }) => {
  if (!errors || !isTouched) return null

  return (
    <Box mt="8px" role="alert">
      {errors.map((error) => (
        <Text key={error} color="failure" mb="4px">
          {error}
        </Text>
      ))}
    </Box>
  )
}
