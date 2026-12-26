import React from 'react'
import styled from 'styled-components'
import useTheme from 'hooks/useTheme'
import { SlideSvgDark, SlideSvgLight } from './SlideSvg'

const Wrapper = styled.div`
  z-index: -1;
  overflow: hidden;
  position: absolute;
  width: 100%;
  height: 100%;
  bottom: 0px;
  left: 0px;
`

const Slide = styled.div`
  position: absolute;
  width: 100%;
  bottom: -3px;
`

/** The curved slope behind the text at the bottom of a hero section. */
const HeroSlide: React.FC<{ className?: string }> = ({ className }) => {
  const { isDark } = useTheme()

  return (
    <Wrapper className={className}>
      <Slide>{isDark ? <SlideSvgDark width="100%" /> : <SlideSvgLight width="100%" />}</Slide>
    </Wrapper>
  )
}

export default HeroSlide
