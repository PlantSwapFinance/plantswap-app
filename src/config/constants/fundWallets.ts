export const BURN_ADDRESS = '0x000000000000000000000000000000000000dEaD'

/**
 * Wallet that receives the MasterGardener harvest fee share and the garden deposit fees.
 * What it collects is split as announced on the Development Fund page.
 */
export const DEVELOPMENT_FUND_WALLET = '0xcab64A8d400FD7d9F563292E6135285FD9E54980'

/** Wallet whose collected tokens are all burned. */
export const BURN_WALLET = '0x58915bDC4E89db019849C7f43841f0AeCd1DcfC0'

/**
 * Isolated burn wallet: buys and burns PLANT with tokens that may be malicious, kept apart from
 * the main burn wallet so a bad token cannot reach it.
 */
export const BURN_ISOLATED_WALLET = '0xE5EA440fF25472B09BA31371BF154ed05f1d0182'

/** Operating expenses: the main operating wallet. */
export const OPERATING_MAIN_WALLET = '0x48Ed3104659C4ae85Ca655Bb37B1E6737ADc67B3'

/** Operating expenses: the dev wallet, used for deployment and testing. */
export const OPERATING_DEV_WALLET = '0xb57f4678fc7b6dC1b0ef174994f7E47E2Ee04B4C'

/** Wallet that receives the tree planting share of the Development Fund split. */
export const TREE_PLANTING_WALLET = '0x3c9EB506C8Eaa64bA5f274B5188ae64Ce0c364A5'

/** Main PlantSwap wallet: owner of the MasterGardener and of the fixed price sale. */
export const PLANTSWAP_MAIN_WALLET = '0x54195fd92Ce010B4273A5948A1061b40Dd944De4'

/** Shares in basis points (10000 = 100%). */
export const DEVELOPMENT_FUND_SPLIT = {
  trees: 4500,
  burn: 4500,
  treasury: 1000,
}
