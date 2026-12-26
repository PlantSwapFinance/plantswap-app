import * as THREE from 'three'
import React, { useEffect, useMemo, useRef } from 'react'
import styled from 'styled-components'
import { useFrame } from '@react-three/fiber'
import Scene3D from 'components/Scene3D/Scene3D'
import type { Hotspots } from '../land/hotspots'
import type { LandScene } from '../land/landModel'
import Backdrop from './Backdrop'
import Ground from './Ground'
import JourneyCamera, { JourneyWorld } from './JourneyCamera'
import JourneyDebug from './JourneyDebug'
import { JOURNEY_END, STOPS } from './journeyMap'
import { JourneyStateContext, createJourneyState, useJourneyState } from './journeyState'
import { getPalette } from './palette'
import LeafDrift from './LeafDrift'
import Meadow from './Meadow'
import ReadySignal from './ReadySignal'
import FarmStop from './stops/FarmStop'
import FundSplitStop, { LaneLabels } from './stops/FundSplitStop'
import LogoFieldStop from './stops/LogoFieldStop'
import SeedStop from './stops/SeedStop'
import StoryStop from './stops/StoryStop'
import { FARM, FORK, LOGO_FIELD, STORY } from './world'
import { ModelsContext } from './models'
import useScrollProgress, { SectionRefs } from './useScrollProgress'

const DebugPanel = styled.pre`
  position: absolute;
  right: 16px;
  bottom: 16px;
  margin: 0;
  padding: 8px 12px;
  border-radius: 8px;
  background: rgba(0, 0, 0, 0.75);
  color: #ffffff;
  font: 12px/1.5 monospace;
`

const isDebug = (): boolean => new URLSearchParams(window.location.search).get('journeyDebug') === '1'

/** Further than the fog lets anyone see from any point of the journey. */
const SIGHT = 50

/** Shows its children only for a part of the journey, so distant stops cost nothing. */
const Visit: React.FC<{ from: number; to: number; x: number; children: React.ReactNode }> = ({
  from,
  to,
  x,
  children,
}) => {
  const journey = useJourneyState()
  const group = useRef<THREE.Group>(null)
  useFrame(({ camera }) => {
    if (!group.current) return
    // The camera only gets this far in the valley above the router, where other places hide this one.
    const near = Math.abs(camera.position.x - x) < SIGHT && camera.position.z > -SIGHT
    group.current.visible = near && journey.progress >= from && journey.progress <= to
  })
  return <group ref={group}>{children}</group>
}

/** The journey's own ground ends behind its horizon. This one carries on under the other places. */
const WORLD_GROUND = { size: [420, 420] as [number, number], position: [20, -0.02, -80] as [number, number, number] }

const INITIAL_CAMERA = { position: [0.2, 1, 5.4] as [number, number, number], near: 0.1, far: 160 }

export interface HomeJourneyProps {
  /** The hero, the farm, the story, the Development Fund and the field sections. */
  sections: SectionRefs
  isDark: boolean
  labels: LaneLabels
  /** The visitor's land in the hero, and the page elements that lie over its crops. */
  land: LandScene
  hotspots: Hotspots
  onReady: () => void
  /** Set when the scene is the valley above the router: a flight plan then leads the camera. */
  world?: JourneyWorld
  paused?: boolean
  /** `false` until something shows the barn or the coins, so they are not downloaded for nothing. */
  models?: boolean
  /** The other places of the valley. */
  children?: React.ReactNode
}

/**
 * The home page as one place: from a seed, through the farm, to the forest
 * the Development Fund plants, and over it to a field that is the logo. Decorative: the page's own text says it all.
 * Loaded lazily, inside a <Scene3DBoundary>.
 */
const HomeJourney: React.FC<HomeJourneyProps> = ({
  sections,
  isDark,
  labels,
  land,
  hotspots,
  onReady,
  world,
  paused,
  models = true,
  children,
}) => {
  const scrollProgress = useScrollProgress(sections)
  const journey = useMemo(createJourneyState, [])
  const palette = getPalette(isDark)
  const debug = useMemo(isDebug, [])
  const debugPanel = useRef<HTMLPreElement>(null)

  // Handy when tuning the path in the console.
  useEffect(() => {
    if (!debug) return undefined
    const target = window as Window & { journey?: unknown }
    target.journey = journey
    return () => {
      delete target.journey
    }
  }, [debug, journey])

  return (
    <>
      <Scene3D decorative shadows="soft" paused={paused} camera={INITIAL_CAMERA}>
        <JourneyStateContext.Provider value={journey}>
          <JourneyCamera scrollProgress={scrollProgress} world={world} />
          <Backdrop palette={palette} />
          <Visit x={0} from={0} to={STOPS.farmEnd + 0.04}>
            <SeedStop palette={palette} land={land} hotspots={hotspots} hero={sections[0]} />
          </Visit>
          <ModelsContext.Provider value={models}>
            <Visit x={FARM.x} from={STOPS.seedEnd - 0.12} to={STOPS.fundStart + 0.05}>
              <FarmStop palette={palette} />
            </Visit>
            <Visit x={STORY.x} from={STOPS.farmEnd - 0.05} to={STOPS.fundStart}>
              <StoryStop />
            </Visit>
            <Visit x={FORK.x} from={STOPS.farmEnd - 0.05} to={STOPS.fieldStart}>
              <FundSplitStop labels={labels} />
            </Visit>
          </ModelsContext.Provider>
          <Visit x={LOGO_FIELD.x} from={STOPS.fundEnd} to={JOURNEY_END}>
            <LogoFieldStop palette={palette} />
          </Visit>
          <Meadow palette={palette} />
          <LeafDrift />
          {children && <Ground palette={palette} {...WORLD_GROUND} />}
          {children}
          <ReadySignal onReady={onReady} />
          {debug && <JourneyDebug output={debugPanel} />}
        </JourneyStateContext.Provider>
      </Scene3D>
      {debug && <DebugPanel ref={debugPanel} />}
    </>
  )
}

export default HomeJourney
