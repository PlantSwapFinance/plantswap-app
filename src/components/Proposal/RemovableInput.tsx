import React, { useState } from 'react'
import { Box, CloseIcon, IconButton, Input } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'

interface RemovableInputProps {
  value: string
  placeholder: string
  onTextInput: (value: string) => void
  onRemove?: () => void
}

/** A line of text that warns once it was filled in and emptied again. */
const RemovableInput: React.FC<RemovableInputProps> = ({ value, placeholder, onTextInput, onRemove }) => {
  const { t } = useTranslation()
  const [isDirty, setIsDirty] = useState(false)

  return (
    <Box position="relative" mb="16px">
      <Input
        scale="lg"
        value={value}
        placeholder={placeholder}
        aria-label={placeholder}
        isWarning={isDirty && value.length === 0}
        onChange={(evt: React.ChangeEvent<HTMLInputElement>) => {
          setIsDirty(true)
          onTextInput(evt.currentTarget.value)
        }}
      />
      {onRemove && (
        <Box position="absolute" right="8px" top="0px" zIndex={30}>
          <IconButton type="button" variant="text" onClick={onRemove} aria-label={t('Remove')}>
            <CloseIcon />
          </IconButton>
        </Box>
      )}
    </Box>
  )
}

export default RemovableInput
