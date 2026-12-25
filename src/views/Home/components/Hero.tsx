import React, { useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import styled, { keyframes } from 'styled-components'
import { Flex, Heading, Button } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import ConnectWalletButton from 'components/ConnectWalletButton'
import useTheme from 'hooks/useTheme'
import { SlideSvgDark, SlideSvgLight } from './SlideSvg'
import { getSrcSet } from './CompositeImage'
import useActiveWeb3React from '../../../hooks/useActiveWeb3React'
import DemoLabel from '../land/DemoLabel'
import type { Hotspots } from '../land/hotspots'
import LandPanel from '../land/LandPanel'
import type { Land } from '../land/useLand'
import { JOURNEY_ON, JourneyScrim } from '../scene/journeyStyles'

const flyingAnim = () => keyframes`
  from {
    transform: translate(0,  0px);
  }
  50% {
    transform: translate(-5px, -5px);
  }
  to {
    transform: translate(0, 0px);
  }  
`

const BgWrapper = styled.div`
  z-index: -1;
  overflow: hidden;
  position: absolute;
  width: 100%;
  height: 100%;
  bottom: 0px;
  left: 0px;

  ${JOURNEY_ON} {
    display: none;
  }
`

const InnerWrapper = styled.div`
  position: absolute;
  width: 100%;
  bottom: -3px;
`

const BunnyWrapper = styled.div`
  width: 100%;
  animation: ${flyingAnim} 3.5s ease-in-out infinite;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }

  /* The scene shows the same plant in the same place. The box stays, so the text does not move. */
  ${JOURNEY_ON} {
    visibility: hidden;
  }
`

/** Lies over the scene. Only the hotspots inside take the mouse. */
const HotspotLayer = styled.div`
  position: absolute;
  inset: 0;
  pointer-events: none;
`

const imagePath = '/images/home/plantswap/'
const imageSrc = 'plant'

interface HeroProps {
  land: Land
  hotspots: Hotspots
  /** The scene is on screen, in place of the picture. */
  sceneOn: boolean
}

const Hero: React.FC<HeroProps> = ({ land, hotspots, sceneOn }) => {
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()
  const { theme } = useTheme()
  const [hotspotLayer, setHotspotLayer] = useState<HTMLElement | null>(null)

  return (
    <>
      <BgWrapper>
        <InnerWrapper>{theme.isDark ? <SlideSvgDark width="100%" /> : <SlideSvgLight width="100%" />}</InnerWrapper>
      </BgWrapper>
      <Flex
        position="relative"
        flexDirection={['column-reverse', null, null, 'row']}
        alignItems={['flex-end', null, null, 'center']}
        justifyContent="center"
      >
        <JourneyScrim as={Flex} flex="1" flexDirection="column">
          <Heading as="h1" scale="xxl" color="secondary" mb="24px">
            {t('DeFi that helps the planet')}
          </Heading>
          <Heading scale="md" mb="24px">
            {t(
              'Build with us the most helpful and fun decentralized platform to plant trees, preserve the rainforest, protect wildlife, and much more.',
            )}
          </Heading>
          <Flex>
            {!account && <ConnectWalletButton mr="8px" />}
            <Button as={RouterLink} to="/swap" variant="secondary" mr="16px">
              {t('Trade Now')}
            </Button>
          </Flex>
          <LandPanel land={land} hotspots={hotspots} hotspotLayer={hotspotLayer} />
        </JourneyScrim>
        <Flex
          height={['192px', null, null, '100%']}
          width={['192px', null, null, '100%']}
          flex={[null, null, null, '1']}
          mb={['24px', null, null, '0']}
          position="relative"
        >
          <BunnyWrapper>
            <img
              src={`${imagePath}${imageSrc}.png`}
              srcSet={getSrcSet(imagePath, imageSrc)}
              alt={t('Plantswap.finance')}
            />
          </BunnyWrapper>
          {sceneOn && land.status === 'demo' && <DemoLabel />}
          {sceneOn && <HotspotLayer ref={setHotspotLayer} />}
        </Flex>
      </Flex>
    </>
  )
}

export default Hero
