import React from 'react'
import { Heading } from '@plantswap/uikit'
import styled from 'styled-components'
import Container from 'components/Layout/Container'
import ContentMarkdown from 'components/Content/ContentMarkdown'
import ContentSections from 'components/Content/ContentSections'
import { getAppGuide } from 'config/content/appGuides'
import useScrollToHash from 'hooks/useScrollToHash'
import useLocalizedContent from 'hooks/useLocalizedContent'

const Aside = styled.section`
  width: 100%;
  border-top: 1px solid ${({ theme }) => theme.colors.cardBorder};
  background: ${({ theme }) => theme.colors.background};
`

const Guide: React.FC<{ path: string }> = ({ path }) => {
  const source = getAppGuide(path)
  const guide = useLocalizedContent(source)
  useScrollToHash()

  if (!guide) return null

  return (
    <Aside aria-labelledby="page-guide">
      <Container py="48px">
        <Heading as="h2" scale="xl" color="secondary" mb="16px" id="page-guide">
          {guide.heading}
        </Heading>
        <ContentMarkdown>{guide.intro}</ContentMarkdown>
        <ContentSections content={source} />
      </Container>
    </Aside>
  )
}

export default Guide
