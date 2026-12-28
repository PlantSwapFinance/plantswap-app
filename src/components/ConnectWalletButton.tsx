import React, { useCallback } from 'react'
import { Button, ConnectorNames, useWalletModal } from '@plantswap/uikit'
import useAuth from 'hooks/useAuth'
import { useTranslation } from 'contexts/Localization'
import { setPendingWalletConnect, trackEvent } from 'utils/analytics'
import { markWalletConnectIntent } from 'utils/walletConnectIntent'

const ConnectWalletButton = (props) => {
  const { t } = useTranslation()
  const { login, logout } = useAuth()
  const loginFromModal = useCallback(
    (connectorId: ConnectorNames) => {
      markWalletConnectIntent()
      // Set here, not in `login`: the reconnect at page load must not count as a success.
      setPendingWalletConnect(connectorId)
      login(connectorId)
    },
    [login],
  )
  const { onPresentConnectModal } = useWalletModal(loginFromModal, logout, undefined, {
    connectWallet: t('Connect Wallet'),
    more: t('More'),
    noWallet: t("Haven't got a crypto wallet yet?"),
    learnHowToConnect: t('Learn How to Connect'),
  })

  const handleClick = () => {
    trackEvent('wallet_connect_click', { page_path: window.location.pathname })
    onPresentConnectModal()
  }

  return (
    <Button onClick={handleClick} {...props}>
      {t('Connect Wallet')}
    </Button>
  )
}

export default ConnectWalletButton
