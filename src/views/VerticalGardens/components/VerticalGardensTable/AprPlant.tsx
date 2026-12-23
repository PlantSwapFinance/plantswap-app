import React from 'react'
import { Flex, useModal, CalculateIcon, Skeleton, FlexProps, Button } from '@plantswap/uikit'
import { useBlocksPerYear } from 'state/block/hooks'
import { usePricePlantBusd, usePriceCakeBusd } from 'state/farms/hooks'
import ApyCalculatorModal from 'components/ApyCalculatorModal'
import Balance from 'components/Balance'
import { VerticalGarden } from 'state/types'
import { useTranslation } from 'contexts/Localization'
import { getAddress } from 'utils/addressHelpers'
import { getVerticalGardenAprs } from '../../helpers'

interface AprProps extends FlexProps {
  verticalGarden: VerticalGarden
  showIcon?: boolean
}

const Apr: React.FC<AprProps> = ({ verticalGarden, showIcon = true, ...props }) => {
  const { 
    verticalEarningToken, 
    verticalGardenMasterGardenerAllocPt,
    isFinished, 
   } = verticalGarden
  const { t } = useTranslation()
  const plantPrice = usePricePlantBusd()
  const cakePrice = usePriceCakeBusd()
  const blocksPerYear = useBlocksPerYear()
  const roundingDecimals = 2
  const performanceFee = 0
  const compoundFrequency = 0

  const apyModalLink = verticalEarningToken?.address ? `/swap?outputCurrency=${getAddress(verticalEarningToken.address)}` : '/swap'

  const { plantTokenApr: plantTokenApy } = getVerticalGardenAprs(verticalGarden, plantPrice, cakePrice, blocksPerYear)

  const [onPresentApyModal] = useModal(
    <ApyCalculatorModal
      tokenPrice={plantPrice.toNumber()}
      apr={plantTokenApy.toNumber()}
      linkLabel={t('Get %symbol%', { symbol: verticalEarningToken?.symbol })}
      linkHref={apyModalLink}
      earningTokenSymbol={verticalEarningToken.symbol}
      roundingDecimals={roundingDecimals}
      compoundFrequency={compoundFrequency}
      performanceFee={performanceFee}
    />,
  )

  const openRoiModal = (event: React.MouseEvent<HTMLElement>) => {
    event.stopPropagation()
    onPresentApyModal()
  }

  return (
    <Flex alignItems="center" justifyContent="space-between" {...props}>
      {verticalGardenMasterGardenerAllocPt > 0 || isFinished ? (
        <>
          <Balance
            onClick={openRoiModal}
            fontSize="16px"
            isDisabled={isFinished}
            value={isFinished ? 0 : plantTokenApy.toNumber()}
            decimals={2}
            unit="%"
          />
          {!isFinished && showIcon && (
            <Button onClick={openRoiModal} variant="text" width="20px" height="20px" padding="0px" marginLeft="4px">
              <CalculateIcon color="textSubtle" width="20px" />
            </Button>
          )}
        </>
      ) : (
        <Skeleton width="80px" height="16px" />
      )}
    </Flex>
  )
}

export default Apr
