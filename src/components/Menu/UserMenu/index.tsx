import { Flex, LogoutIcon, useModal, UserMenu as UIKitUserMenu, UserMenuDivider, UserMenuItem } from '@plantswap/uikit'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import useAuth from 'hooks/useAuth'
import { useProfile } from 'state/profile/hooks'
import ConnectWalletButton from 'components/ConnectWalletButton'
import { WALLET_BUTTON_PROPS } from 'components/Effects3D'
import { useHasLowBnbBalance } from 'contexts/BnbBalanceContext'
import { useTranslation } from 'contexts/Localization'
import WalletModal, { WalletView } from './WalletModal'
import ProfileUserMenuItem from './ProfileUserMenuItem'
import WalletUserMenuItem from './WalletUserMenuItem'

const UserMenu = () => {
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()
  const { logout } = useAuth()
  const { isInitialized, isLoading, profile } = useProfile()
  const [onPresentWalletModal] = useModal(<WalletModal initialView={WalletView.WALLET_INFO} />)
  const [onPresentTransactionModal] = useModal(<WalletModal initialView={WalletView.TRANSACTIONS} />)
  const hasProfile = isInitialized && !!profile
  // The picture is missing when its metadata could not be read; the menu then shows its wallet icon.
  const avatarSrc = profile?.nft ? `/images/nfts/${profile.nft.images.sm}` : undefined
  const hasLowBnbBalance = useHasLowBnbBalance()

  if (!account) {
    return <ConnectWalletButton scale="sm" {...WALLET_BUTTON_PROPS} />
  }

  return (
    <UIKitUserMenu account={account} avatarSrc={avatarSrc} {...WALLET_BUTTON_PROPS}>
      <WalletUserMenuItem hasLowBnbBalance={hasLowBnbBalance} onPresentWalletModal={onPresentWalletModal} />
      <UserMenuItem as="button" onClick={onPresentTransactionModal}>
        {t('Transactions')}
      </UserMenuItem>
      <UserMenuDivider />
      <ProfileUserMenuItem isLoading={isLoading} hasProfile={hasProfile} />
      <UserMenuDivider />
      <UserMenuItem as="button" onClick={logout}>
        <Flex alignItems="center" justifyContent="space-between" width="100%">
          {t('Disconnect')}
          <LogoutIcon aria-hidden="true" />
        </Flex>
      </UserMenuItem>
    </UIKitUserMenu>
  )
}

export default UserMenu
