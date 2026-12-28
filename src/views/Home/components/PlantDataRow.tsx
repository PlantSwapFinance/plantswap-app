import React from 'react'
import donations from 'config/constants/donations'
import { useTotalSupply, FetchStatus } from 'hooks/useTokenBalance'
import { getBalanceNumber, formatLocalisedCompactNumber } from 'utils/formatBalance'
import { usePricePlantBusd } from 'state/farms/hooks'
import { Flex, Text, Heading, Skeleton } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import Balance from 'components/Balance'
import { StatColumn, StatRow } from 'components/StatRow'
import { BurnDissolve } from 'components/Effects3D'

const emissionsPerBlock = 0.02

/** Stands in for a figure that is loading, or that could not be read. */
const MissingValue: React.FC<{ failed: boolean }> = ({ failed }) => {
  const { t } = useTranslation()

  return failed ? (
    <Heading scale="lg" color="textSubtle" title={t('Unavailable')}>
      —
    </Heading>
  ) : (
    <Skeleton height={24} width={126} my="4px" />
  )
}

interface PlantDataRowProps {
  /** In whole PLANT. Undefined while it is loading or failed. The hero uses it too, so the page reads it once. */
  burnedBalance: number | undefined
  burnedStatus: FetchStatus
}

const PlantDataRow: React.FC<PlantDataRowProps> = ({ burnedBalance, burnedStatus }) => {
  const { t } = useTranslation()
  const { totalSupply, fetchStatus: supplyStatus } = useTotalSupply()
  // Circulating supply needs both reads; undefined while either is still loading or failed
  const plantSupply =
    totalSupply && burnedBalance !== undefined ? getBalanceNumber(totalSupply) - burnedBalance : undefined
  const supplyFailed = supplyStatus === FetchStatus.FAILED || burnedStatus === FetchStatus.FAILED
  const burnedFailed = burnedStatus === FetchStatus.FAILED
  const plantPriceBusd = usePricePlantBusd()
  const mcap = plantSupply !== undefined ? plantPriceBusd.times(plantSupply) : undefined
  const mcapString = mcap ? formatLocalisedCompactNumber(mcap.toNumber()) : ''
  const ecologicalContributionString = donations.reduce((sum, { amountUsd }) => sum + amountUsd, 0).toLocaleString()

  return (
    <StatRow $columns={5}>
      <Flex flexDirection="column">
        <Text color="textSubtle">{t('Total supply')}</Text>
        {plantSupply !== undefined ? (
          <Balance decimals={0} lineHeight="1.1" fontSize="24px" bold value={plantSupply} />
        ) : (
          <MissingValue failed={supplyFailed} />
        )}
      </Flex>
      <StatColumn>
        <Text color="textSubtle">{t('Burned to date')}</Text>
        {burnedBalance !== undefined ? (
          <Flex alignItems="center">
            <Balance decimals={0} lineHeight="1.1" fontSize="24px" bold value={burnedBalance} />
            <BurnDissolve />
          </Flex>
        ) : (
          <MissingValue failed={burnedFailed} />
        )}
      </StatColumn>
      <StatColumn $noMobileBorder>
        <Text color="textSubtle">{t('Total contribution')}</Text>
        <Heading scale="lg">
          {t('$%ecologicalContribution%', { ecologicalContribution: ecologicalContributionString })}
        </Heading>
      </StatColumn>
      <StatColumn $noMobileBorder>
        <Text color="textSubtle">{t('Market cap')}</Text>
        {mcap?.gt(0) && mcapString ? (
          <Heading scale="lg">{t('$%marketCap%', { marketCap: mcapString })}</Heading>
        ) : (
          <MissingValue failed={supplyFailed} />
        )}
      </StatColumn>
      <StatColumn>
        <Text color="textSubtle">{t('Current emissions')}</Text>

        <Heading scale="lg">{t('%plantEmissions%/block', { plantEmissions: emissionsPerBlock })}</Heading>
      </StatColumn>
    </StatRow>
  )
}

export default PlantDataRow
