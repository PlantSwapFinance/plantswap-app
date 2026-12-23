import React from 'react'
import { Flex, TooltipText, IconButton, useModal, CalculateIcon, Skeleton, useTooltip } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import Balance from 'components/Balance'
import { useBlocksPerYear } from 'state/block/hooks'
import { usePricePlantBusd, usePriceCakeBusd } from 'state/farms/hooks'
import ApyCalculatorModal from 'components/ApyCalculatorModal'
import { VerticalGarden } from 'state/types'
import { getAddress } from 'utils/addressHelpers'
import { getVerticalGardenAprs } from '../../helpers'

interface AprRowProps {
  verticalGarden: VerticalGarden
  performanceFee?: number
}

const AprRow: React.FC<AprRowProps> = ({ verticalGarden }) => {
  const { t } = useTranslation()
  const { 
    stakingToken, 
    stakingRewardToken, 
    verticalEarningToken, 
    verticalGardenMasterGardenerAllocPt,
    isFinished, 
    stakingRewardTokenPrice, 
    isAutoVault } = verticalGarden

  const tooltipContent = isAutoVault
    ? t('APY includes compounding, APR doesn’t. This pool’s PLANT is compounded automatically, so we show APY.')
    : t('This pool’s rewards aren’t compounded automatically, so we show APR')

  const { targetRef, tooltip, tooltipVisible } = useTooltip(tooltipContent, { placement: 'bottom-start' })

  const plantPrice = usePricePlantBusd()
  const cakePrice = usePriceCakeBusd()
  const blocksPerYear = useBlocksPerYear()

  const roundingDecimals = 2
  const compoundFrequency = 0
  const performanceFee = 0

  const { rewardTokenApr: rewardTokenApy, plantTokenApr: plantTokenApy } = getVerticalGardenAprs(
    verticalGarden,
    plantPrice,
    cakePrice,
    blocksPerYear,
  )

  const apyModalLink = stakingToken.address ? `/swap?outputCurrency=${getAddress(stakingToken.address)}` : '/swap'

  const [onPresentPlantApyModal] = useModal(
    <ApyCalculatorModal
      tokenPrice={plantPrice.toNumber()}
      apr={plantTokenApy.toNumber()}
      linkLabel={t('Get %symbol%', { symbol: verticalEarningToken.symbol })}
      linkHref={apyModalLink}
      earningTokenSymbol={verticalEarningToken.symbol}
      roundingDecimals={roundingDecimals}
      compoundFrequency={compoundFrequency}
      performanceFee={performanceFee}
    />,
  )
  const [onPresentApyModal] = useModal(
    <ApyCalculatorModal
      tokenPrice={stakingRewardTokenPrice ?? 0}
      apr={rewardTokenApy.toNumber()}
      linkLabel={t('Get %symbol%', { symbol: stakingRewardToken.symbol })}
      linkHref={apyModalLink}
      earningTokenSymbol={stakingRewardToken.symbol}
      roundingDecimals={roundingDecimals}
      compoundFrequency={compoundFrequency}
      performanceFee={performanceFee}
    />,
  )

  return (
    <>
    {verticalGardenMasterGardenerAllocPt > 0 && (
      <>
      <Flex alignItems="center" justifyContent="space-between">
        {tooltipVisible && tooltip}
        <TooltipText ref={targetRef}>{verticalEarningToken.symbol} {`${t('APR')}:`}</TooltipText>
        {isFinished ? (
          <Skeleton width="82px" height="32px" />
        ) : (
          <Flex alignItems="center">
            <Balance
              fontSize="16px"
              isDisabled={isFinished}
              value={plantTokenApy.toNumber()}
              decimals={2}
              unit="%"
              bold
            />
            <IconButton onClick={onPresentPlantApyModal} variant="text" scale="sm">
              <CalculateIcon color="textSubtle" width="18px" />
            </IconButton>
          </Flex>
        )}
      </Flex>
      </>
    )}
    <Flex alignItems="center" justifyContent="space-between">
      {tooltipVisible && tooltip}
      <TooltipText ref={targetRef}>{stakingRewardToken.symbol} {`${t('APR')}:`}</TooltipText>
      {isFinished ? (
        <Skeleton width="82px" height="32px" />
      ) : (
        <Flex alignItems="center">
          <Balance
            fontSize="16px"
            isDisabled={isFinished}
            value={rewardTokenApy.toNumber()}
            decimals={2}
            unit="%"
            bold
          />
          <IconButton onClick={onPresentApyModal} variant="text" scale="sm">
            <CalculateIcon color="textSubtle" width="18px" />
          </IconButton>
        </Flex>
      )}
    </Flex>
    </>
  )
}

export default AprRow
