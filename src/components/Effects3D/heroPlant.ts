import type { EffectRequests } from './types'
import { getWalletButtonBox } from './walletButton'

/** Spread on the box of the plant in the home page's hero, picture or scene, so effects can find it. */
export const HERO_PLANT_PROPS = { 'data-hero-plant': '' }

/** The ring has to reach past the leaves of the plant. */
const RING_SHARE = 1 / 200
const MAX_SCALE = 2.4

/** The bloom of a connected wallet: around the plant while it is on screen, else around the wallet button. */
export const getBloom = (): EffectRequests['bloom'] => {
  const box = document.querySelector('[data-hero-plant]')?.getBoundingClientRect()
  const middle = box ? box.top + box.height / 2 : -1
  if (!box || middle < 0 || middle > window.innerHeight) return { origin: getWalletButtonBox() }
  return { origin: box, scale: Math.min(Math.min(box.width, box.height) * RING_SHARE, MAX_SCALE) }
}
