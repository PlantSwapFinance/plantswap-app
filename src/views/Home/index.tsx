import React, { lazy, useMemo, useRef } from 'react'
import styled from 'styled-components'
import { Scene3DBoundary } from 'components/Scene3D'
import { usePublishHome, useWorldOpening } from 'components/World'
import PageSection from 'components/PageSection'
import useTheme from 'hooks/useTheme'
import { useBurnedBalance } from 'hooks/useTokenBalance'
import { getPlantAddress } from 'utils/addressHelpers'
import { getBalanceNumber } from 'utils/formatBalance'
import { useTranslation } from 'contexts/Localization'
import Container from 'components/Layout/Container'
import Hero from './components/Hero'
import { plantSectionData } from './components/SalesSection/data'
import SalesSection from './components/SalesSection'
import PlantDataRow from './components/PlantDataRow'
import UserBanner from './components/UserBanner'
import { WedgeTopLeft, InnerWedgeWrapper, OuterWedgeWrapper } from './components/WedgeSvgs'
import DevelopmentFund from './components/DevelopmentFund'
import FieldSection from './components/FieldSection'
import JourneyStem from './components/JourneyStem'
import StorySection from './components/StorySection'
import useActiveWeb3React from '../../hooks/useActiveWeb3React'
import useLand from './land/useLand'
import useJourney from './scene/useJourney'
import { JOURNEY_ON, JOURNEY_SIZED, JourneyScrim } from './scene/journeyStyles'

// three.js and the scene load once the page is idle, and only where the journey runs.
const HomeJourney = lazy(() => import('./scene/HomeJourney'))

const HomeRoot = styled.div`
  position: relative;
`

/** As tall as the page, so the canvas inside it can stick to the viewport all the way down. */
const JourneyTrack = styled.div`
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;

  /* The canvas wrapper sets its own pointer-events. */
  * {
    pointer-events: none !important;
  }
`

/**
 * Sticky and not fixed: the menu shell puts a transform on the page, and
 * inside a transform `position: fixed` scrolls away with the content.
 */
const journeyBoxStyle: React.CSSProperties = { position: 'sticky', top: 0, height: '100vh' }

const JourneySection = styled(PageSection)`
  ${JOURNEY_SIZED} {
    min-height: 100vh;
    justify-content: center;
  }

  ${JOURNEY_ON} {
    background: transparent;
  }
`

/** The banner of a connected wallet lies over the top of the hero, on one row from the `lg` breakpoint. */
const BANNER_HEIGHT = 148

const StyledHeroSection = styled(JourneySection)<{ $hasBanner: boolean }>`
  padding-top: 16px;

  ${({ theme }) => theme.mediaQueries.md} {
    padding-top: 48px;
  }

  ${({ theme }) => theme.mediaQueries.lg} {
    ${({ $hasBanner }) => $hasBanner && `padding-top: ${BANNER_HEIGHT}px;`}
  }
`

/** The scene melts into the page below it. */
const LastSection = styled(JourneySection)`
  ${JOURNEY_ON} {
    &::after {
      content: '';
      position: absolute;
      inset: auto 0 0;
      height: 140px;
      background: linear-gradient(transparent, ${({ theme }) => theme.colors.background});
      pointer-events: none;
    }
  }
`

const FundWedge = styled(OuterWedgeWrapper)`
  ${JOURNEY_ON} {
    display: none;
  }
`

const UserBannerWrapper = styled(Container)`
  z-index: 1;
  position: absolute;
  width: 100%;
  top: 0px;
  left: 50%;
  transform: translate(-50%, 0);
  padding-left: 0px;
  padding-right: 0px;

  ${({ theme }) => theme.mediaQueries.lg} {
    padding-left: 24px;
    padding-right: 24px;
  }
`

const Home: React.FC = () => {
  const { theme } = useTheme()
  const { account } = useActiveWeb3React()
  const { t } = useTranslation()
  const journey = useJourney()
  const { balance: burned, fetchStatus: burnedStatus } = useBurnedBalance(getPlantAddress())
  const burnedBalance = burned ? getBalanceNumber(burned) : undefined
  const land = useLand(burnedBalance)
  const hotspots = useRef(new Map<string, HTMLElement>())

  const rootRef = useRef<HTMLDivElement>(null)
  const heroRef = useRef<HTMLDivElement>(null)
  const farmRef = useRef<HTMLDivElement>(null)
  const storyRef = useRef<HTMLDivElement>(null)
  const fundRef = useRef<HTMLDivElement>(null)
  const fieldRef = useRef<HTMLDivElement>(null)
  const sections = useMemo(() => [heroRef, farmRef, storyRef, fundRef, fieldRef], [])
  const stops = useMemo(
    () => [
      { id: 'home', label: t('Your land') },
      { id: 'farm', label: t('Farm PLANT') },
      { id: 'story', label: t('From a swap to a tree') },
      { id: 'fund', label: t('Development Fund') },
      { id: 'impact', label: t('Donations') },
    ],
    [t],
  )
  const labels = useMemo(() => ({ trees: t('Trees'), burn: t('Burned'), treasury: t('Treasury') }), [t])
  useWorldOpening(rootRef)
  usePublishHome({ sections, labels, land: land.scene, hotspots })

  const HomeSectionContainerStyles = { margin: '0', width: '100%', maxWidth: '968px' }

  return (
    <HomeRoot ref={rootRef} data-journey={journey.status}>
      {journey.mounted && (
        <JourneyTrack aria-hidden="true">
          <Scene3DBoundary fallback={null} onFail={journey.onFail} style={journeyBoxStyle}>
            <HomeJourney
              sections={sections}
              isDark={theme.isDark}
              labels={labels}
              land={land.scene}
              hotspots={hotspots}
              onReady={journey.onReady}
            />
          </Scene3DBoundary>
        </JourneyTrack>
      )}
      <JourneyStem sections={sections} stops={stops} />
      <div ref={heroRef} id="home">
        <StyledHeroSection
          innerProps={{ style: { margin: '0', width: '100%' } }}
          background={
            theme.isDark
              ? 'linear-gradient(139.73deg, #2D221F 25%, #183224 100%)'
              : 'linear-gradient(139.73deg, #FFFFFF 0%, #71BE63 100%)'
          }
          index={2}
          hasCurvedDivider={false}
          $hasBanner={Boolean(account)}
        >
          {account && (
            <UserBannerWrapper>
              <UserBanner />
            </UserBannerWrapper>
          )}
          <Hero land={land} hotspots={hotspots} journey={journey.status} burned={burnedBalance} />
        </StyledHeroSection>
      </div>
      <div ref={farmRef} id="farm">
        <JourneySection
          innerProps={{ style: HomeSectionContainerStyles }}
          background={theme.colors.background}
          index={2}
          hasCurvedDivider={false}
        >
          <SalesSection {...plantSectionData} imagesHidden={journey.status === 'on'} />
          <JourneyScrim>
            <PlantDataRow burnedBalance={burnedBalance} burnedStatus={burnedStatus} />
          </JourneyScrim>
        </JourneySection>
      </div>
      <div ref={storyRef} id="story">
        <JourneySection
          innerProps={{ style: { margin: '0', width: '100%' } }}
          background={theme.isDark ? '#183224' : '#E4F8D3'}
          index={2}
          hasCurvedDivider={false}
        >
          <StorySection />
        </JourneySection>
      </div>
      <div ref={fundRef} id="fund">
        <JourneySection
          innerProps={{ style: { margin: '0', width: '100%' } }}
          background={
            theme.isDark
              ? 'radial-gradient(103.12% 50% at 10% 50%, #183224 0%, #2D221F 100%)'
              : 'linear-gradient(139.73deg, #FFFFFF 0%, #71BE63 100%)'
          }
          index={2}
          hasCurvedDivider={false}
        >
          <FundWedge>
            <InnerWedgeWrapper top fill={theme.isDark ? '#183224' : '#E4F8D3'}>
              <WedgeTopLeft />
            </InnerWedgeWrapper>
          </FundWedge>
          <DevelopmentFund />
        </JourneySection>
      </div>
      <div ref={fieldRef} id="impact">
        <LastSection
          innerProps={{ style: { margin: '0', width: '100%' } }}
          background={theme.colors.background}
          index={2}
          hasCurvedDivider={false}
        >
          <FieldSection />
        </LastSection>
      </div>
    </HomeRoot>
  )
}

export default Home
