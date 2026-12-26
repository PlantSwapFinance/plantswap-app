import React from 'react'
import { Flex, Text } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import Balance from 'components/Balance'
import { StatColumn, StatRow } from 'components/StatRow'

const PlantDataRow: React.FC = () => {
  const { t } = useTranslation()

  // Kept by hand: the foundation contract does not report them yet.
  const stats = [
    { label: t('Total donation'), value: 10500, unit: ' USDC' },
    { label: t('Pending donation'), value: 250, unit: ' USDC' },
    { label: t('Number of Foundation validated'), value: 1 },
    { label: t('Total Foundation proposed'), value: 1 },
  ]

  return (
    <StatRow $columns={stats.length}>
      {stats.map(({ label, value, unit }, index) => {
        const Column = index === 0 ? Flex : StatColumn
        return (
          <Column key={label} flexDirection="column">
            <Text color="textSubtle">{label}</Text>
            <Balance decimals={0} lineHeight="1.1" fontSize="24px" bold value={value} unit={unit} />
          </Column>
        )
      })}
    </StatRow>
  )
}

export default PlantDataRow
