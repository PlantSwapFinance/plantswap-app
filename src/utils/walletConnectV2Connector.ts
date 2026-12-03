import { AbstractConnector } from '@web3-react/abstract-connector'
import type { ConnectorUpdate } from '@web3-react/types'
import { EthereumProvider } from '@walletconnect/ethereum-provider'

export class UserRejectedRequestError extends Error {
  constructor() {
    super()
    this.name = 'UserRejectedRequestError'
    this.message = 'The user rejected the connection request.'
  }
}

interface WalletConnectV2Arguments {
  projectId: string
  chainId: number
  rpcUrl: string
  metadata?: { name: string; description: string; url: string; icons: string[] }
}

type WCProvider = Awaited<ReturnType<typeof EthereumProvider.init>>

/**
 * WalletConnect v2 connector for @web3-react/core v6 (the official v6 connector only supports the
 * v1 bridge, which was shut down in 2023). Uses the WalletConnect modal for QR code / mobile deep links.
 */
export class WalletConnectV2Connector extends AbstractConnector {
  private readonly config: WalletConnectV2Arguments

  public walletConnectProvider?: WCProvider | null

  constructor(config: WalletConnectV2Arguments) {
    super({ supportedChainIds: [config.chainId] })
    this.config = config
  }

  private handleChainChanged = (chainId: string | number): void => {
    this.emitUpdate({ chainId })
  }

  private handleAccountsChanged = (accounts: string[]): void => {
    this.emitUpdate({ account: accounts[0] ?? null })
  }

  private handleDisconnect = (): void => {
    this.emitDeactivate()
    this.removeListeners()
    this.walletConnectProvider = null
  }

  private removeListeners() {
    const provider = this.walletConnectProvider
    if (!provider) return
    provider.removeListener('chainChanged', this.handleChainChanged)
    provider.removeListener('accountsChanged', this.handleAccountsChanged)
    provider.removeListener('disconnect', this.handleDisconnect)
  }

  public async activate(): Promise<ConnectorUpdate> {
    if (!this.walletConnectProvider) {
      const { projectId, chainId, rpcUrl, metadata } = this.config
      this.walletConnectProvider = await EthereumProvider.init({
        projectId,
        chains: [chainId],
        showQrModal: true,
        rpcMap: { [chainId]: rpcUrl },
        metadata,
      })
    }
    const provider = this.walletConnectProvider

    provider.on('chainChanged', this.handleChainChanged)
    provider.on('accountsChanged', this.handleAccountsChanged)
    provider.on('disconnect', this.handleDisconnect)

    try {
      // Restores a persisted session, or opens the WalletConnect modal (QR on desktop, wallet list on mobile).
      const accounts = (await provider.enable()) as string[]
      return { provider, chainId: provider.chainId, account: accounts[0] }
    } catch {
      this.removeListeners()
      this.walletConnectProvider = null
      // Closing the modal rejects the connection request.
      throw new UserRejectedRequestError()
    }
  }

  public async getProvider() {
    return this.walletConnectProvider
  }

  public async getChainId(): Promise<number | string> {
    return this.walletConnectProvider?.chainId ?? this.config.chainId
  }

  public async getAccount(): Promise<null | string> {
    return this.walletConnectProvider?.accounts?.[0] ?? null
  }

  public deactivate() {
    this.removeListeners()
  }

  public async close() {
    this.removeListeners()
    try {
      await this.walletConnectProvider?.disconnect()
    } catch {
      // the session may already be gone
    }
    this.walletConnectProvider = null
    this.emitDeactivate()
  }
}
