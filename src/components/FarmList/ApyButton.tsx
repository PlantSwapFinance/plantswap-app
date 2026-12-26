import React from 'react'
import BigNumber from 'bignumber.js'
import { IconButton, useModal, CalculateIcon } from '@plantswap/uikit'
import ApyCalculatorModal from 'components/ApyCalculatorModal'
import { useTranslation } from 'contexts/Localization'
import { getFarmTokenPath } from './farmUrls'
import { getDisplayApr } from './helpers'
import { FarmWithStakedValue } from './types'

interface ApyButtonProps {
  farm: FarmWithStakedValue
  plantPrice: BigNumber
}

/** Opens the ROI calculator of a farm whose APR is known. */
const ApyButton: React.FC<ApyButtonProps> = ({ farm, plantPrice }) => {
  const { t } = useTranslation()
  const [onPresentApyModal] = useModal(
    <ApyCalculatorModal
      linkLabel={t('Get %symbol%', { symbol: farm.lpSymbol })}
      tokenPrice={plantPrice.toNumber()}
      apr={farm.apr}
      displayApr={getDisplayApr(farm)}
      linkHref={getFarmTokenPath(farm)}
      // Adds the trading fees of the pair, which a single token does not earn.
      isFarm={!farm.isTokenOnly}
    />,
  )

  const handleClick = (event: React.MouseEvent) => {
    // The table row behind the button expands on click.
    event.stopPropagation()
    onPresentApyModal()
  }

  return (
    <IconButton onClick={handleClick} variant="text" scale="sm" ml="4px" aria-label={t('ROI')}>
      <CalculateIcon width="18px" />
    </IconButton>
  )
}

export default ApyButton
