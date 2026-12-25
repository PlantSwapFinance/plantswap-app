import type { RefObject } from 'react'

/**
 * The elements that lie over the crops of the scene, by position id. React
 * renders them, and the scene moves them each frame: they start hidden, and
 * stay so where the scene does not run.
 */
export type Hotspots = RefObject<Map<string, HTMLElement>>
