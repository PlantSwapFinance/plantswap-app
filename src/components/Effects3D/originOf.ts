import type { EffectOrigin } from './types'

/**
 * Where an element is on screen. Its button can be gone by the time the
 * transaction is confirmed (a modal closed meanwhile): the middle of the page then.
 */
const originOf = (element: Element): EffectOrigin =>
  element.isConnected
    ? element.getBoundingClientRect()
    : { left: window.innerWidth / 2, top: window.innerHeight / 2, width: 0, height: 0 }

export default originOf
