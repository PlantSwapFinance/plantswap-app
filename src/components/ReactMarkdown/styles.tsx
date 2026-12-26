import React from 'react'
import { Heading, Text } from '@plantswap/uikit'
import omit from 'lodash/omit'
import type { Components, ExtraProps } from 'react-markdown'
import styled from 'styled-components'

const Table = styled.table`
  margin-bottom: 32px;
  margin-top: 32px;
  width: 100%;

  td,
  th {
    color: ${({ theme }) => theme.colors.text};
    padding: 8px;
  }
`

const ThemedComponent = styled.div`
  color: ${({ theme }) => theme.colors.text};
  margin-bottom: 16px;
  margin-top: 16px;

  li {
    margin-bottom: 8px;
  }
`

const Pre = styled.pre`
  color: ${({ theme }) => theme.colors.text};
  margin-bottom: 16px;
  margin-top: 16px;
  max-width: 100%;
  overflow-x: auto;
`

/** react-markdown also hands over the syntax node, which is not an HTML attribute. */
const withoutNode = (Component: React.ElementType, extraProps: object = {}) => {
  const MarkdownElement: React.FC<ExtraProps> = (props) => <Component {...extraProps} {...omit(props, 'node')} />
  return MarkdownElement
}

const Title = withoutNode(Heading, { as: 'h4', scale: 'lg', my: '16px' })

const markdownComponents: Components = {
  h1: Title,
  h2: Title,
  h3: Title,
  h4: Title,
  h5: Title,
  h6: Title,
  p: withoutNode(Text, { as: 'p', my: '16px' }),
  table: withoutNode(Table),
  ol: withoutNode(ThemedComponent, { as: 'ol' }),
  ul: withoutNode(ThemedComponent, { as: 'ul' }),
  pre: withoutNode(Pre),
}

export default markdownComponents
