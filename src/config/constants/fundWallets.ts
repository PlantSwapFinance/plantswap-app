export const BURN_ADDRESS = '0x000000000000000000000000000000000000dEaD'

/**
 * Wallet that receives the MasterGardener harvest fee share and the garden deposit fees.
 * What it collects is split as announced on the Development Fund page.
 */
export const DEVELOPMENT_FUND_WALLET = '0xcab64A8d400FD7d9F563292E6135285FD9E54980'

/** Wallet whose collected tokens are all burned. */
export const BURN_WALLET = '0x58915bDC4E89db019849C7f43841f0AeCd1DcfC0'

/** Wallet that receives the tree planting share of the Development Fund split. */
export const TREE_PLANTING_WALLET = '0x3c9EB506C8Eaa64bA5f274B5188ae64Ce0c364A5'

/** Shares in basis points (10000 = 100%). */
export const DEVELOPMENT_FUND_SPLIT = {
  trees: 4500,
  burn: 4500,
  treasury: 1000,
}
