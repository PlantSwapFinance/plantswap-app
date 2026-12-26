import type { Token } from 'config/constants/types'

/** A box on screen, in CSS pixels. Normally the `getBoundingClientRect()` of the button that was clicked. */
export type EffectOrigin = Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>

/** What each effect of the overlay needs to know. */
export interface EffectRequests {
  /** `amount` in whole tokens: more tokens, more coins. `token` is the one on the coins, PLANT by default. */
  harvest: { origin: EffectOrigin; amount: number; token?: Token }
  celebration: { origin: EffectOrigin }
  burn: { origin: EffectOrigin; amount?: number }
  /** `scale` 1 suits a button. */
  bloom: { origin: EffectOrigin; scale?: number }
}

export type EffectType = keyof EffectRequests

/** An effect that was asked for: its type, its request and when it was asked. */
export type Effect = {
  [Type in EffectType]: { id: number; type: Type; request: EffectRequests[Type]; requestedAt: number }
}[EffectType]

/**
 * Plays an effect over the page. Returns false when it will not play: 3D or
 * this effect is turned off, the device cannot run it, or the user prefers
 * reduced motion.
 */
export type PlayEffect = <Type extends EffectType>(type: Type, request: EffectRequests[Type]) => boolean
