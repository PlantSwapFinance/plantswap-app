import React, { useMemo, useRef } from 'react'
import { useTranslation } from 'contexts/Localization'
import { DEMO_SCENE } from 'views/Home/land/landModel'
import HomeJourney from 'views/Home/scene/HomeJourney'
import type { FlightPlan } from './flight'
import type { Place } from './places'
import { useWorldStore } from './store'
import Valley from './valley/Valley'

const NO_SECTIONS: [] = []

interface WorldSceneProps {
  isDark: boolean
  plan: FlightPlan
  /** Height of the part of the canvas the page shows, in pixels. `null` for all of it. */
  openingHeight: number | null
  paused: boolean
  place: Place | null
  onReady: () => void
}

/** The valley is the home journey's world: its farm stop is where the Farms page lives. */
const WorldScene: React.FC<WorldSceneProps> = ({ isDark, plan, openingHeight, paused, place, onReady }) => {
  const { t } = useTranslation()
  const home = useWorldStore((state) => state.home)
  const noHotspots = useRef(new Map<string, HTMLElement>())
  const ownLabels = useMemo(() => ({ trees: t('Trees'), burn: t('Burned'), treasury: t('Treasury') }), [t])
  const world = useMemo(() => ({ plan, openingHeight }), [plan, openingHeight])

  return (
    <HomeJourney
      // A visitor who starts on the Farms page has not been home yet.
      sections={home?.sections ?? NO_SECTIONS}
      labels={home?.labels ?? ownLabels}
      land={home?.land ?? DEMO_SCENE}
      hotspots={home?.hotspots ?? noHotspots}
      isDark={isDark}
      onReady={onReady}
      world={world}
      paused={paused}
    >
      <Valley place={place} />
    </HomeJourney>
  )
}

export default WorldScene
