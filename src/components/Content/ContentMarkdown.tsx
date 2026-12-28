import React from 'react'
import ReactMarkdown, { Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Link as RouterLink } from 'react-router-dom'
import styled from 'styled-components'
import { useTranslation } from 'contexts/Localization'
import localizeDocsUrl from 'utils/localizeDocsUrl'

const Wrapper = styled.div`
  color: ${({ theme }) => theme.colors.text};
  line-height: 1.6;

  p,
  ul,
  ol {
    margin-bottom: 16px;
  }

  ul,
  ol {
    padding-left: 24px;
  }

  li {
    margin-bottom: 8px;
    list-style: inherit;
  }

  ul {
    list-style: disc outside;
  }

  ol {
    list-style: decimal outside;
  }

  strong {
    font-weight: 600;
  }

  a {
    color: ${({ theme }) => theme.colors.textSubtle};
    overflow-wrap: anywhere;
    text-decoration: underline;
  }

  code {
    padding: 2px 6px;
    border-radius: 4px;
    background: ${({ theme }) => theme.colors.input};
    font-family: monospace;
    overflow-wrap: anywhere;
  }

  pre {
    margin-bottom: 16px;
    padding: 16px;
    border-radius: 16px;
    background: ${({ theme }) => theme.colors.input};
    overflow-x: auto;
  }

  pre code {
    padding: 0;
    background: none;
    overflow-wrap: normal;
  }
`

const TableScroll = styled.div`
  margin-bottom: 16px;
  overflow-x: auto;

  table {
    width: 100%;
    border-collapse: collapse;
  }

  th,
  td {
    min-width: 96px;
    padding: 12px 8px;
    border-bottom: 1px solid ${({ theme }) => theme.colors.cardBorder};
    text-align: left;
    vertical-align: top;
  }

  th {
    color: ${({ theme }) => theme.colors.textSubtle};
    font-weight: 600;
  }
`

const MarkdownLink: Components['a'] = ({ href = '', children }) => {
  const { currentLanguage } = useTranslation()

  return href.startsWith('/') ? (
    <RouterLink to={href}>{children}</RouterLink>
  ) : (
    <a href={localizeDocsUrl(href, currentLanguage.locale)} target="_blank" rel="noreferrer noopener">
      {children}
    </a>
  )
}

const components: Components = {
  a: MarkdownLink,
  pre: ({ children }) => <pre tabIndex={0}>{children}</pre>,
  table: ({ children }) => (
    <TableScroll tabIndex={0}>
      <table>{children}</table>
    </TableScroll>
  ),
}

const ContentMarkdown: React.FC<{ children: string }> = ({ children }) => (
  <Wrapper>
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
      {children}
    </ReactMarkdown>
  </Wrapper>
)

export default ContentMarkdown
