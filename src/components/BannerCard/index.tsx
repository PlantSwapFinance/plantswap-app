import { Card } from '@plantswap/uikit'
import styled from 'styled-components'

/** A green card that hangs from the top edge of the page. */
const BannerCard = styled(Card)`
  border-top-left-radius: 0px;
  border-top-right-radius: 0px;
  border-bottom: 1px ${({ theme }) => theme.colors.secondary} solid;
  border-left: 1px ${({ theme }) => theme.colors.secondary} solid;
  border-right: 1px ${({ theme }) => theme.colors.secondary} solid;
  background: ${({ theme }) =>
    theme.isDark
      ? 'linear-gradient(360deg, rgba(60, 123, 71, 0.9) 0%, rgba(30, 78, 38, 0.9) 100%)'
      : 'linear-gradient(180deg, rgba(218, 255, 224, 0.9) 0%,  rgba(185, 254, 197, 0.9) 51.04%, rgba(170, 230, 180, 0.9) 100%)'};
`

export default BannerCard
