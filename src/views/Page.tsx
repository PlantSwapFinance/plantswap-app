import React, { useRef } from 'react'
import styled from 'styled-components'
import { Flex } from '@plantswap/uikit'
import { useInValley, useWorldOpening } from 'components/World'
import SubNav from 'components/Menu/SubNav'

const StyledPage = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  padding: 16px;
  padding-bottom: 0;
  min-height: calc(100vh - 64px);
  background: ${({ theme }) => theme.colors.gradients.bubblegum};

  &[data-valley='true'] {
    background: transparent;
  }

  ${({ theme }) => theme.mediaQueries.xs} {
    background-size: auto;
  }

  ${({ theme }) => theme.mediaQueries.sm} {
    padding: 24px;
    padding-bottom: 0;
  }

  ${({ theme }) => theme.mediaQueries.lg} {
    padding-top: 32px;
    min-height: calc(100vh - 64px);
  }
`

interface PageProps extends React.HTMLAttributes<HTMLDivElement> {
  /** The tabs between buying, swapping and liquidity. */
  hasSubNav?: boolean
}

const Page: React.FC<PageProps> = ({ hasSubNav = true, children, ...props }) => {
  const ref = useRef<HTMLDivElement>(null)
  useWorldOpening(ref)
  const inValley = useInValley()

  return (
    <StyledPage ref={ref} data-valley={inValley || undefined} {...props}>
      {hasSubNav && <SubNav />}
      {children}
      <Flex flexGrow={1} />
    </StyledPage>
  )
}

export default Page
