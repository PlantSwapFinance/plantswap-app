import { create } from 'zustand'
import type { HomeJourneyProps } from 'views/Home/scene/HomeJourney'

/** What the home page gives the scene. It stays after the page has gone, for the flight away from it. */
export type HomeContent = Pick<HomeJourneyProps, 'sections' | 'labels' | 'land' | 'hotspots'>

interface WorldState {
  /** Set while a WorldStage may show the valley: the flag is on and this visitor gets 3D. */
  available: boolean
  ready: boolean
  failed: boolean
  home: HomeContent | null
  /** The part of the current page the valley shows through. The whole first screen when there is none. */
  opening: HTMLElement | null
}

/** Shared by the canvas above the router and the pages below it. */
export const useWorldStore = create<WorldState>()(() => ({
  available: false,
  ready: false,
  failed: false,
  home: null,
  opening: null,
}))
