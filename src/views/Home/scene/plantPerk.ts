/**
 * The hero's buttons make the plant perk up. The buttons are in the page and
 * the plant in a canvas above the router, so they meet here. No three.js.
 */
let perks = 0

export const perkPlant = (): void => {
  perks += 1
}

/** Goes up by one with each perk. */
export const getPerks = (): number => perks

/** Spread on whatever should make the plant perk up. */
export const PERK_PROPS = { onPointerEnter: perkPlant, onFocus: perkPlant }
