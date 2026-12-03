import { createContext, useContext } from 'react'
import type { Capability3D } from 'hooks/use3DCapability'

/** Quality a mounted scene should render at. `off` never reaches a scene. */
export type Scene3DQuality = Exclude<Capability3D, 'off'>

export interface Scene3DBoundaryContextValue {
  /** Device capability at mount time; the performance guard may lower the quality from here. */
  capability: Scene3DQuality
  /** Whether the boundary's box is on screen. Scenes pause their render loop when it is not. */
  inView: boolean
  /** Swaps the scene for the boundary's static fallback (lost GL context, frame rate too low). */
  fail: (reason: string) => void
}

/**
 * Provided by Scene3DBoundary. This file imports nothing from three.js, so
 * the boundary can sit in a first-load chunk.
 */
export const Scene3DBoundaryContext = createContext<Scene3DBoundaryContextValue | null>(null)

export interface Scene3DState {
  /** `lite` scenes should drop shadows, postprocessing and large particle counts. */
  quality: Scene3DQuality
  /** When true the scene renders a still frame: skip every `useFrame` animation. */
  reducedMotion: boolean
}

export const Scene3DStateContext = createContext<Scene3DState>({ quality: 'full', reducedMotion: false })

/** For components rendered inside a `<Scene3D>`. */
export const useScene3D = (): Scene3DState => useContext(Scene3DStateContext)
