import React, { useRef } from 'react'
import styled from 'styled-components'
import { Box } from '@plantswap/uikit'
import { useInValley, useWorldAvailable, useWorldOpening } from 'components/World/hooks'
import Container from '../Layout/Container'

const Outer = styled(Box)<{ background?: string }>`
  background: ${({ theme, background }) => background || theme.colors.gradients.bubblegum};

  /* The valley is the picture then. The space stays, so nothing moves. */
  &[data-valley='true'] {
    background: transparent;

    img {
      visibility: hidden;
    }

    &[data-wide] {
      background: linear-gradient(
        90deg,
        ${({ theme }) => theme.colors.background}d9 var(--solid),
        ${({ theme }) => theme.colors.background}00 var(--clear)
      );
    }

    &[data-wide='half'] {
      --solid: 34%;
      --clear: 60%;
    }

    &[data-wide='full'] {
      --solid: 45%;
      --clear: 88%;
    }
  }
`

const Inner = styled(Container)`
  padding-top: 32px;
  padding-bottom: 32px;
`

/** Enough to see a whole barn, on pages with a line of text or two. */
const VALLEY_HEIGHT = '350px'

interface PageHeaderProps {
  background?: string
  /** The text reaches the scenery, or lies over it: in the valley it gets a soft backing. */
  wide?: 'half' | 'full'
  children?: React.ReactNode
}

const PageHeader: React.FC<PageHeaderProps> = ({ background, wide, children, ...props }) => {
  const ref = useRef<HTMLDivElement>(null)
  useWorldOpening(ref)
  const inValley = useInValley()
  // Set before the valley appears, so nothing moves when it does.
  const minHeight = useWorldAvailable() ? VALLEY_HEIGHT : undefined

  return (
    <div ref={ref}>
      <Outer
        background={background}
        data-valley={inValley || undefined}
        data-wide={wide}
        style={{ minHeight }}
        {...props}
      >
        <Inner>{children}</Inner>
      </Outer>
    </div>
  )
}

export default PageHeader
