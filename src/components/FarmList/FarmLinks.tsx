import React from 'react'
import styled from 'styled-components'
import { LinkExternal } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import { Farm } from 'state/types'
import { getFarmContractUrl, getFarmInfoUrl, getFarmTokenPath } from './farmUrls'

const StyledLinkExternal = styled(LinkExternal)`
  font-weight: 400;
`

/** Where to get the staking token, while the farm still pays, and where to look it up. */
const FarmLinks: React.FC<{ farm: Farm; isLive: boolean }> = ({ farm, isLive }) => {
  const { t } = useTranslation()

  return (
    <>
      {isLive && (
        <StyledLinkExternal href={getFarmTokenPath(farm)}>
          {t('Get %symbol%', { symbol: farm.lpSymbol })}
        </StyledLinkExternal>
      )}
      <StyledLinkExternal href={getFarmContractUrl(farm)}>{t('View Contract')}</StyledLinkExternal>
      <StyledLinkExternal href={getFarmInfoUrl(farm)}>
        {farm.isTokenOnly ? t('See Token Info') : t('See Pair Info')}
      </StyledLinkExternal>
    </>
  )
}

export default FarmLinks
