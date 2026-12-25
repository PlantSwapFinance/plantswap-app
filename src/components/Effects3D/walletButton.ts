import type { EffectOrigin } from './types'

/** Spread on the wallet button of the top bar, connected or not, so effects can find it. */
export const WALLET_BUTTON_PROPS = { 'data-wallet-button': '' }

export const getWalletButton = (): Element | null => document.querySelector('[data-wallet-button]')

/** Where the wallet button is now. The top right corner when there is none. */
export const getWalletButtonBox = (): EffectOrigin =>
  getWalletButton()?.getBoundingClientRect() ?? { left: window.innerWidth - 80, top: 32, width: 0, height: 0 }

/** One small beat, when the coins land in it. */
export const pulseWalletButton = (): void => {
  getWalletButton()?.animate?.(
    [{ transform: 'scale(1)' }, { transform: 'scale(1.1)', offset: 0.35 }, { transform: 'scale(1)' }],
    { duration: 260, easing: 'ease-out' },
  )
}
