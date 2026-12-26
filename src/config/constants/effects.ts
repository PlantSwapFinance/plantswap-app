/**
 * Switches for the 3D feedback effects. Set one to `false` to turn that effect
 * off for everyone: the page then behaves as it does for a user without 3D.
 */
export const EFFECTS_3D = {
  /** Coins burst from the button after a confirmed harvest. */
  harvest: true,
  /** The same burst in party colours when a collectible is won. When off, confetti shows instead. */
  celebration: true,
  /** The two-faced coin of the "Transaction Submitted" swap modal. */
  swap: true,
  /** The pool as a pond beside the swap form, where a trade lands as a coin. */
  pond: true,
  /** The farm stand beside the fixed price sale, whose scale weighs it against the market. */
  stand: true,
  /** The two springs that feed the pool's pond, beside the form to add liquidity. */
  springs: true,
  /** The sluice and its two buckets, beside the form to remove liquidity. */
  sluice: true,
  /** The ponds of someone's positions, beside the "Your Liquidity" list. */
  positions: true,
  /** The coin that burns away next to the burned PLANT numbers. */
  burn: true,
  /** The ring of leaves after connecting: around the home page's plant, or the wallet button elsewhere. */
  bloom: true,
}
