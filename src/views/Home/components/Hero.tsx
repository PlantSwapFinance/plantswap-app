import React, { lazy, useCallback, useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import styled, { keyframes } from 'styled-components'
import { Flex, Heading, Button } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import ConnectWalletButton from 'components/ConnectWalletButton'
import { HERO_PLANT_PROPS } from 'components/Effects3D'
import { Scene3DBoundary } from 'components/Scene3D'
import use3DCapability from 'hooks/use3DCapability'
import useIdleAfterLoad from 'hooks/useIdleAfterLoad'
import useTheme from 'hooks/useTheme'
import { SlideSvgDark, SlideSvgLight } from './SlideSvg'
import { getSrcSet } from './CompositeImage'
import useActiveWeb3React from '../../../hooks/useActiveWeb3React'
import BurnCaption from '../land/BurnCaption'
import DemoLabel from '../land/DemoLabel'
import type { Hotspots } from '../land/hotspots'
import LandPanel from '../land/LandPanel'
import type { Land } from '../land/useLand'
import { JOURNEY_ON, JourneyScrim } from '../scene/journeyStyles'
import { PERK_PROPS } from '../scene/plantPerk'
import type { JourneyStatus } from '../scene/useJourney'

// three.js and the plant load once the page is idle, and only where the journey does not run.
const HeroSprout = lazy(() => import('../scene/HeroSprout'))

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

const BunnyWrapper = styled.div<{ $replaced: boolean }>`
  width: 100%;
  animation: ${flyingAnim} 3.5s ease-in-out infinite;
  opacity: 1;
  transition: opacity 200ms;

  /* Fades out under the plant that takes its place, and keeps the size of the box. */
  ${({ $replaced }) => $replaced && 'animation: none; opacity: 0;'}

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }

  /* The scene shows the same plant in the same place. The box stays, so the text does not move. */
  ${JOURNEY_ON} {
    visibility: hidden;
  }
`

/** Exactly over the picture, so swapping them moves nothing. */
const SproutLayer = styled.div<{ $shown: boolean }>`
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: ${({ $shown }) => ($shown ? 1 : 0)};
  transition: opacity 200ms;
`

const FILL: React.CSSProperties = { width: '100%', height: '100%' }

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
  /** While it is on, the journey's scene shows the plant and the land in place of the picture. */
  journey: JourneyStatus
  /** PLANT burned so far, once it is known. */
  burned: number | undefined
}

/** The plant on its own, for whoever does not get the journey: phones, and a still one under reduced motion. */
const useSprout = (journey: JourneyStatus) => {
  const capability = use3DCapability()
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const wanted = journey === 'off' && capability !== 'off' && !failed
  const mounted = useIdleAfterLoad(wanted) && wanted
  // A new scene has to report again.
  if (!mounted && ready) setReady(false)

  const onReady = useCallback(() => setReady(true), [])
  const onFail = useCallback(() => setFailed(true), [])
  return { mounted, shown: mounted && ready, onReady, onFail }
}

const Hero: React.FC<HeroProps> = ({ land, hotspots, journey, burned }) => {
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()
  const { theme } = useTheme()
  const [hotspotLayer, setHotspotLayer] = useState<HTMLElement | null>(null)
  const sprout = useSprout(journey)
  const sceneOn = journey === 'on'
  const isDemo = land.status === 'demo'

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
            {!account && <ConnectWalletButton mr="8px" {...PERK_PROPS} />}
            <Button as={RouterLink} to="/swap" variant="secondary" mr="16px" {...PERK_PROPS}>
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
          {...HERO_PLANT_PROPS}
        >
          <BunnyWrapper $replaced={sprout.shown}>
            <img
              src={`${imagePath}${imageSrc}.png`}
              srcSet={getSrcSet(imagePath, imageSrc)}
              alt={t('Plantswap.finance')}
              // Keeps its room while it loads. The box decides the size on screen.
              width={1024}
              height={1024}
            />
          </BunnyWrapper>
          {sprout.mounted && (
            <SproutLayer $shown={sprout.shown} aria-hidden="true">
              <Scene3DBoundary fallback={null} style={FILL} onFail={sprout.onFail}>
                <HeroSprout growth={land.scene.growth} isDark={theme.isDark} onReady={sprout.onReady} />
              </Scene3DBoundary>
            </SproutLayer>
          )}
          {sprout.shown && isDemo && <BurnCaption burned={burned} />}
          {sceneOn && isDemo && <DemoLabel burned={burned} />}
          {sceneOn && <HotspotLayer ref={setHotspotLayer} />}
        </Flex>
      </Flex>
    </>
  )
}

export default Hero
