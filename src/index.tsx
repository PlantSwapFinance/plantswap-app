import React, { useMemo, ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
// Self-host the Kanit font.
import '@fontsource/kanit/400.css'
import '@fontsource/kanit/600.css'
// Polyfill Buffer on globalThis so bn.js and @pancakeswap/sdk can read it.
import { Buffer } from 'buffer'
// Restore removed SDK helpers (CurrencyAmount.ether / .raw / .token) for legacy call sites.
import 'utils/sdkCompat'
import { useTranslation } from './contexts/Localization'
import useActiveWeb3React from './hooks/useActiveWeb3React'
import { BLOCKED_ADDRESSES } from './config/constants'
import ApplicationUpdater from './state/application/updater'
import ListsUpdater from './state/lists/updater'
import MulticallUpdater from './state/multicall/updater'
import TransactionUpdater from './state/transactions/updater'
import App from './App'
import Providers from './Providers'

;(globalThis as unknown as { Buffer: typeof Buffer }).Buffer = Buffer

function Updaters() {
  return (
    <>
      <ListsUpdater />
      <ApplicationUpdater />
      <TransactionUpdater />
      <MulticallUpdater />
    </>
  )
}

function Blocklist({ children }: { children: ReactNode }) {
  const { account } = useActiveWeb3React()
  const { t } = useTranslation()
  const blocked: boolean = useMemo(() => Boolean(account && BLOCKED_ADDRESSES.indexOf(account) !== -1), [account])
  if (blocked) {
    return <div>{t('Blocked address')}</div>
  }
  return <>{children}</>
}

// Static head tags written by scripts/prerender.ts for crawlers. PageMeta
// renders the live ones, so drop these to avoid duplicate titles and metas.
document.querySelectorAll('[data-prerender]').forEach((node) => node.remove())

const container = document.getElementById('root')
const root = createRoot(container as HTMLElement)
root.render(
  <React.StrictMode>
    <Providers>
      <Blocklist>
        <Updaters />
        <App />
      </Blocklist>
    </Providers>
  </React.StrictMode>,
)
