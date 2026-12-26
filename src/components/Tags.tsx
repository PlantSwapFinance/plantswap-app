import React from 'react'
import {
  Tag,
  VerifiedIcon,
  CommunityIcon,
  RefreshIcon,
  AutoRenewIcon,
  TagProps,
  TimerIcon,
  BlockIcon,
  VoteIcon,
} from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'

type TagIcon = typeof VerifiedIcon

/** A tag with a fixed label, look and icon. The label is the English text, which is also its translation key. */
const createTag = (label: string, look: TagProps, Icon?: TagIcon, iconColor: string = look.variant) => {
  const FixedTag: React.FC<TagProps> = (props) => {
    const { t } = useTranslation()
    return (
      <Tag {...look} startIcon={Icon && <Icon width="18px" color={iconColor} mr="4px" />} {...props}>
        {t(label)}
      </Tag>
    )
  }
  FixedTag.displayName = `${label}Tag`
  return FixedTag
}

const COMMUNITY: TagProps = { variant: 'failure', outline: true }

export const CoreTag = createTag('Core', { variant: 'secondary', outline: true }, VerifiedIcon)
export const CommunityTag = createTag('Community', COMMUNITY, CommunityIcon)
export const BinanceTag = createTag('Binance', COMMUNITY, CommunityIcon)
export const PancakeswapTag = createTag('PancakeSwap', COMMUNITY, CommunityIcon)
export const ApeswapTag = createTag('ApeSwap', COMMUNITY, CommunityIcon)
export const GoosefinanceTag = createTag('GooseFinance', COMMUNITY, CommunityIcon)
export const CafeswapTag = createTag('CafeSwap', COMMUNITY, CommunityIcon)
export const DualTag = createTag('Dual', { variant: 'textSubtle', outline: true })
export const ManualPoolTag = createTag('Manual', { variant: 'secondary', outline: true }, RefreshIcon)
export const CompoundingPoolTag = createTag('Auto', { variant: 'success', outline: true }, AutoRenewIcon)
export const VoteNowTag = createTag('Vote Now', { variant: 'success' }, VoteIcon)
export const SoonTag = createTag('Soon', { variant: 'binance' }, TimerIcon, 'success')
export const ClosedTag = createTag('Closed', { variant: 'textDisabled' }, BlockIcon)
