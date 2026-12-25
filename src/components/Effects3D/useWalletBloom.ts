import { useEffect } from 'react'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import { consumeWalletConnectIntent } from 'utils/walletConnectIntent'
import { useEffects3D } from './context'
import { getWalletButtonBox } from './walletButton'

/**
 * Opens a ring of leaves around the wallet button when the user connects a
 * wallet. The automatic reconnect at page load does not count.
 */
const useWalletBloom = (): void => {
  const { account } = useActiveWeb3React()
  const { play } = useEffects3D()

  useEffect(() => {
    // Asked for by the user, and only once per connection: switching accounts in the wallet does not bloom.
    if (account && consumeWalletConnectIntent()) {
      play('bloom', { origin: getWalletButtonBox() })
    }
  }, [account, play])
}

export default useWalletBloom
