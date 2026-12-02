/**
 * EIP-6963 multi-injected-provider discovery.
 * Wallets announce themselves via events instead of racing for `window.ethereum`. The injected
 * connector (@web3-react/injected-connector v6) only reads `window.ethereum`, so when a wallet
 * announced itself but did not populate `window.ethereum`, we expose the discovered provider there.
 * @see https://eips.ethereum.org/EIPS/eip-6963
 */
export interface Eip6963ProviderDetail {
  info: { uuid: string; name: string; icon: string; rdns: string }
  provider: any
}

const discovered = new Map<string, Eip6963ProviderDetail>()
let started = false

const PREFERRED_RDNS = ['io.metamask', 'com.trustwallet.app', 'com.coinbase.wallet']

export const getDiscoveredProviders = (): Eip6963ProviderDetail[] => Array.from(discovered.values())

const pickDefault = (): Eip6963ProviderDetail | undefined => {
  const all = getDiscoveredProviders()
  return PREFERRED_RDNS.map((rdns) => all.find((d) => d.info.rdns === rdns)).find(Boolean) ?? all[0]
}

export const startEip6963Discovery = () => {
  if (started || typeof window === 'undefined') return
  started = true

  window.addEventListener('eip6963:announceProvider', ((event: CustomEvent<Eip6963ProviderDetail>) => {
    const detail = event.detail
    if (!detail?.info?.uuid || !detail.provider) return
    discovered.set(detail.info.uuid, detail)

    if (!window.ethereum) {
      const chosen = pickDefault()
      if (chosen) {
        ;(window as any).ethereum = chosen.provider
        window.dispatchEvent(new Event('ethereum#initialized'))
      }
    }
  }) as EventListener)

  window.dispatchEvent(new Event('eip6963:requestProvider'))
}
