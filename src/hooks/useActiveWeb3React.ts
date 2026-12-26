import { useEffect, useState, useRef, useCallback } from 'react'
import { useWeb3React } from '@web3-react/core'
import type { AbstractConnector } from '@web3-react/abstract-connector'
import { BrowserProvider } from 'ethers'
import { simpleRpcProvider } from 'utils/providers'

/**
 * Provides a web3 provider with or without user's signer.
 * Recreate web3 instance only if the provider changes.
 *
 * Written against @web3-react/core v6, which exposes:
 *   - `library` (the ethers provider from `getLibrary`)
 *   - `activate(connector, errorCallback?)` / `deactivate()` on the context
 *   - `active` flag computed from chainId + account
 *
 * The connector packages (`@web3-react/injected-connector`,
 * `@web3-react/walletconnect-connector`) are on v6 as well — keeping the
 * core package on v6 is what makes the `activate(connector, …)` call sites
 * in `useAuth` and friends type- and runtime-compatible.
 *
 * The return type is intentionally left untyped (TS-inferred): the original
 * v6 `Web3ReactContextInterface` import path no longer resolves cleanly with
 * the current dependency graph, so we hardcode the shape we expose.
 */
const useActiveWeb3React = () => {
  const context = useWeb3React()
  const refEth = useRef(context.library)
  const [provider, setProvider] = useState<BrowserProvider>(
    (context.library as unknown as BrowserProvider | undefined) || (simpleRpcProvider as unknown as BrowserProvider),
  )

  useEffect(() => {
    if (context.library !== refEth.current) {
      setProvider(
        (context.library as unknown as BrowserProvider | undefined) ||
          (simpleRpcProvider as unknown as BrowserProvider),
      )
      refEth.current = context.library
    }
  }, [context.library])

  // `context` is a new object after every wallet state change, while its
  // `activate` and `deactivate` are stable. Depending on the whole object made
  // `activate` change on every update, which made `login` change, which made
  // `useEagerConnect` log in again: an endless reconnect loop that re-rendered
  // the whole app for as long as a wallet was connected.
  const { activate: contextActivate, deactivate: contextDeactivate } = context
  const connectorRef = useRef(context.connector)
  connectorRef.current = context.connector

  const activate = useCallback(
    async (connector?: AbstractConnector, callback?: (error: Error) => void) => {
      const target = connector ?? connectorRef.current
      if (!target) throw new Error('No active connector to activate')
      await contextActivate(target, callback)
    },
    [contextActivate],
  )

  const deactivate = useCallback(() => {
    void contextDeactivate()
  }, [contextDeactivate])

  const active = Boolean(context.active)

  return {
    connector: context.connector,
    library: provider,
    chainId: context.chainId ?? parseInt(import.meta.env.REACT_APP_CHAIN_ID, 10),
    account: context.account ?? undefined,
    active,
    activate,
    deactivate,
    error: context.error,
  }
}

export default useActiveWeb3React
