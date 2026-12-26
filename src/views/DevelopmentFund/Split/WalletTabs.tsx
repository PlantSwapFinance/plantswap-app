import React, { useState } from 'react'
import { ButtonMenu, ButtonMenuItem, Flex } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import { MODE_WALLETS, Mode, MODES } from './wallets'

const MODE_LABELS: Record<Mode, string> = {
  [Mode.DEVELOPMENT_FUND]: 'Development Fund',
  [Mode.BURN]: 'Burn wallet',
  [Mode.TREE_PLANTING]: 'Tree planting',
  [Mode.OPERATING_EXPENSES]: 'Operating expenses',
}

/** The labels of the child tabs, in the order of `MODE_WALLETS`. */
const CHILD_LABELS: Partial<Record<Mode, string[]>> = {
  [Mode.BURN]: ['Main', 'Isolated'],
  [Mode.OPERATING_EXPENSES]: ['Main', 'Dev wallet', 'PlantSwap Manager'],
}

interface WalletTabsProps {
  mode: Mode
  wallet: string
  onSelect: (wallet: string) => void
}

const WalletTabs: React.FC<WalletTabsProps> = ({ mode, wallet, onSelect }) => {
  const { t } = useTranslation()
  // Coming back to a tab opens the child tab it was left on.
  const [lastWallets, setLastWallets] = useState<Partial<Record<Mode, string>>>({})
  const childLabels = CHILD_LABELS[mode]

  const selectMode = (next: Mode) => {
    if (next === mode) return
    setLastWallets((prev) => ({ ...prev, [mode]: wallet }))
    onSelect(lastWallets[next] ?? MODE_WALLETS[next][0])
  }

  return (
    <Flex flexDirection="column" alignItems="center" mb="24px" style={{ gap: '12px' }}>
      <ButtonMenu activeIndex={mode} onItemClick={(index) => selectMode(MODES[index])} scale="sm" variant="subtle">
        {MODES.map((item) => (
          <ButtonMenuItem key={item}>{t(MODE_LABELS[item])}</ButtonMenuItem>
        ))}
      </ButtonMenu>
      {childLabels && (
        <ButtonMenu
          activeIndex={MODE_WALLETS[mode].indexOf(wallet)}
          onItemClick={(index) => onSelect(MODE_WALLETS[mode][index])}
          scale="sm"
          variant="subtle"
        >
          {childLabels.map((label) => (
            <ButtonMenuItem key={label}>{t(label)}</ButtonMenuItem>
          ))}
        </ButtonMenu>
      )}
    </Flex>
  )
}

export default WalletTabs
