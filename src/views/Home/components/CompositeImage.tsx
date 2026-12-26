import React from 'react'
import styled, { keyframes } from 'styled-components'
import Plant from 'components/PLANT'
import { Box } from '@plantswap/uikit'
import { getImageUrl, getSrcSet } from 'utils/imageSrcSet'

const floatingAnim = (x: string, y: string) => keyframes`
  from {
    transform: translate(0,  0px);
  }
  50% {
    transform: translate(${x}, ${y});
  }
  to {
    transform: translate(0, 0px);
  }  
`

const Wrapper = styled(Box)<{ $maxHeight: string }>`
  position: relative;
  max-height: ${({ $maxHeight }) => $maxHeight};

  & :nth-child(2) {
    animation: ${floatingAnim('3px', '15px')} 3s ease-in-out infinite;
    animation-delay: 1s;
  }

  & :nth-child(3) {
    animation: ${floatingAnim('5px', '10px')} 3s ease-in-out infinite;
    animation-delay: 0.66s;
  }

  & :nth-child(4) {
    animation: ${floatingAnim('6px', '5px')} 3s ease-in-out infinite;
    animation-delay: 0.33s;
  }

  & :nth-child(5) {
    animation: ${floatingAnim('4px', '12px')} 3s ease-in-out infinite;
    animation-delay: 0s;
  }

  @media (prefers-reduced-motion: reduce) {
    & :nth-child(n) {
      animation: none;
    }
  }
`

const DummyImg = styled.img<{ $maxHeight: string }>`
  max-height: ${({ $maxHeight }) => $maxHeight};
  visibility: hidden;
`

const ImageWrapper = styled(Box)`
  height: 100%;
  position: absolute;
  top: 0;
  left: 0;

  img {
    max-height: 100%;
    width: auto;
  }
`

interface ImageAttributes {
  src: string
  alt: string
}

export interface CompositeImageProps {
  path: string
  attributes: ImageAttributes[]
}

interface ComponentProps extends CompositeImageProps {
  maxHeight?: string
  /** Renders only the placeholder that gives the box its size. */
  hidden?: boolean
}

/** The animated plant takes the place of the still pictures in this folder. */
const PLANT_PATH = '/images/home/plant/'

const CompositeImage: React.FC<ComponentProps> = ({ path, attributes, maxHeight = '512px', hidden = false }) => {
  return (
    <Wrapper $maxHeight={maxHeight}>
      <DummyImg
        src={getImageUrl(path, attributes[0].src)}
        $maxHeight={maxHeight}
        alt=""
        srcSet={getSrcSet(path, attributes[0].src)}
      />
      {!hidden &&
        attributes.map((image) => (
          <ImageWrapper key={image.src}>
            {path === PLANT_PATH ? (
              <Plant />
            ) : (
              <img
                src={getImageUrl(path, image.src)}
                srcSet={getSrcSet(path, image.src)}
                alt={image.alt}
                loading="lazy"
                decoding="async"
              />
            )}
          </ImageWrapper>
        ))}
    </Wrapper>
  )
}

export default CompositeImage
