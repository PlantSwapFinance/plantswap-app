import {
  BURN_ISOLATED_WALLET,
  BURN_WALLET,
  DEVELOPMENT_FUND_WALLET,
  OPERATING_DEV_WALLET,
  OPERATING_MAIN_WALLET,
  PLANTSWAP_MAIN_WALLET,
  TREE_PLANTING_WALLET,
} from 'config/constants/fundWallets'
import { sameAddress } from './format'

/** The top tabs, in order. */
export enum Mode {
  DEVELOPMENT_FUND = 0,
  BURN = 1,
  TREE_PLANTING = 2,
  OPERATING_EXPENSES = 3,
}

/** The wallets of each tab. The tabs with several show them as child tabs, in this order. */
export const MODE_WALLETS: Record<Mode, string[]> = {
  [Mode.DEVELOPMENT_FUND]: [DEVELOPMENT_FUND_WALLET],
  [Mode.BURN]: [BURN_WALLET, BURN_ISOLATED_WALLET],
  [Mode.TREE_PLANTING]: [TREE_PLANTING_WALLET],
  [Mode.OPERATING_EXPENSES]: [OPERATING_MAIN_WALLET, OPERATING_DEV_WALLET, PLANTSWAP_MAIN_WALLET],
}

export const MODES = [Mode.DEVELOPMENT_FUND, Mode.BURN, Mode.TREE_PLANTING, Mode.OPERATING_EXPENSES]

/** The tab showing `address`, the Development Fund when no tab does. */
export const findMode = (address?: string): Mode =>
  MODES.find((mode) => MODE_WALLETS[mode].some((wallet) => sameAddress(wallet, address))) ?? Mode.DEVELOPMENT_FUND

/** The operating expenses and tree planting wallets are shown for information: no split, swap or burn there. */
export const isInfoOnly = (mode: Mode) => mode === Mode.OPERATING_EXPENSES || mode === Mode.TREE_PLANTING
