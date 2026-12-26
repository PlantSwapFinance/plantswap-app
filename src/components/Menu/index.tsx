import React from 'react'
import { Menu as UikitMenu } from '@plantswap/uikit'
import { languageList } from 'config/localization/languages'
import { useTranslation } from 'contexts/Localization'
import useIsAdmin from 'hooks/useIsAdmin'
import useTheme from 'hooks/useTheme'
import { usePricePlantBusd } from 'state/farms/hooks'
import getMenuEntries from './config'
import UserMenu from './UserMenu'

const Menu: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const isAdmin = useIsAdmin()
  const { isDark, toggleTheme } = useTheme()
  const plantPriceUsd = usePricePlantBusd()
  const { currentLanguage, setLanguage, t } = useTranslation()

  return (
    <UikitMenu
      userMenu={<UserMenu />}
      isDark={isDark}
      toggleTheme={toggleTheme}
      currentLang={currentLanguage.code}
      langs={languageList}
      setLang={setLanguage}
      plantPriceUsd={plantPriceUsd.toNumber()}
      links={getMenuEntries(t, isAdmin)}
    >
      {children}
    </UikitMenu>
  )
}

export default Menu
