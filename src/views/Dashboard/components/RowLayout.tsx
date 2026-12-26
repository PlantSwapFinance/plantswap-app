import React from 'react'
import styled from 'styled-components'
import { Flex, LogoIcon, OpenNewIcon, PencilIcon, Text } from '@plantswap/uikit'

/** What a row is, on the left of it. */
export const Details = styled(Flex)`
  flex: 1;
  flex-direction: column;
  justify-content: center;
  min-width: 0;
  padding: 0 8px;
  overflow-wrap: anywhere;
`

/** The secondary facts of a row, next to its buttons. */
export const Meta = styled(Flex)`
  flex-direction: column;
  justify-content: center;
  min-width: 0;
  padding: 16px;
  overflow-wrap: anywhere;
`

const ICONS = { user: LogoIcon, edit: PencilIcon, page: OpenNewIcon }

export const IconText: React.FC<{ icon: keyof typeof ICONS; fontSize?: string; children?: React.ReactNode }> = ({
  icon,
  fontSize = '14px',
  children,
}) => {
  const Icon = ICONS[icon]
  return (
    <Flex alignItems="center">
      <Icon width="18px" color="textSubtle" mr="4px" />
      <Text color="textSubtle" fontSize={fontSize}>
        {children}
      </Text>
    </Flex>
  )
}
