import { KeyboardEvent, ReactNode } from 'react'
import type { Currency, CurrencyAmount, Pair } from '@pancakeswap/sdk'
import {
  Button,
  Text,
  ChevronUpIcon,
  ChevronDownIcon,
  Card,
  CardBody,
  Flex,
  CardProps,
  AddIcon,
} from '@plantswap/uikit'
import { Link } from 'react-router-dom'
import styled from 'styled-components'
import { useTranslation } from 'contexts/Localization'
import { currencyId } from '../../utils/currencyId'
import { unwrappedToken } from '../../utils/wrappedCurrency'

import { LightCard } from '../Card'
import { AutoColumn } from '../Layout/Column'
import CurrencyLogo from '../Logo/CurrencyLogo'
import { DoubleCurrencyLogo } from '../Logo'
import { RowBetween, RowFixed } from '../Layout/Row'
import usePoolPosition from './usePoolPosition'

const FixedHeightRow = styled(RowBetween)`
  height: 24px;
`

/** A row with how much of a token the position holds. */
const PooledRow = ({ label, amount }: { label: ReactNode; amount?: CurrencyAmount<Currency> }) => (
  <FixedHeightRow>
    {label}
    {amount ? (
      <RowFixed>
        <Text ml="6px">{amount.toSignificant(6)}</Text>
      </RowFixed>
    ) : (
      '-'
    )}
  </FixedHeightRow>
)

interface MinimalPositionCardProps {
  pair: Pair
  showUnwrapped?: boolean
}

export function MinimalPositionCard({ pair, showUnwrapped = false }: MinimalPositionCardProps) {
  const { t } = useTranslation()
  const { balance, share, deposited } = usePoolPosition(pair)
  const currency0 = showUnwrapped ? pair.token0 : unwrappedToken(pair.token0)
  const currency1 = showUnwrapped ? pair.token1 : unwrappedToken(pair.token1)

  if (!balance || balance.quotient === 0n) {
    return (
      <LightCard>
        <Text fontSize="14px" style={{ textAlign: 'center' }}>
          <span role="img" aria-label="plant-icon">
            🌱
          </span>{' '}
          {t(
            "By adding liquidity you'll earn 0.17% of all trades on this pair proportional to your share of the pool. Fees are added to the pool, accrue in real time and can be claimed by withdrawing your liquidity.",
          )}
        </Text>
      </LightCard>
    )
  }

  return (
    <Card>
      <CardBody>
        <AutoColumn gap="16px">
          <FixedHeightRow>
            <RowFixed>
              <Text color="secondary" bold>
                {t('LP tokens in your wallet')}
              </Text>
            </RowFixed>
          </FixedHeightRow>
          <FixedHeightRow>
            <RowFixed>
              <DoubleCurrencyLogo currency0={currency0} currency1={currency1} margin size={20} />
              <Text small color="textSubtle">
                {currency0.symbol}-{currency1.symbol} LP
              </Text>
            </RowFixed>
            <RowFixed>
              <Text>{balance.toSignificant(4)}</Text>
            </RowFixed>
          </FixedHeightRow>
          <AutoColumn gap="4px">
            <FixedHeightRow>
              <Text color="textSubtle" small>
                {t('Share of Pool')}:
              </Text>
              <Text>{share ? `${share.toFixed(6)}%` : '-'}</Text>
            </FixedHeightRow>
            {[currency0, currency1].map((currency, index) => (
              <PooledRow
                key={currency.wrapped.address}
                label={
                  <Text color="textSubtle" small>
                    {t('Pooled %asset%', { asset: currency.symbol })}:
                  </Text>
                }
                amount={deposited[index]}
              />
            ))}
          </AutoColumn>
        </AutoColumn>
      </CardBody>
    </Card>
  )
}

interface FullPositionCardProps extends CardProps {
  pair: Pair
  /** Whether the card shows the amounts and the buttons. */
  isOpen: boolean
  onToggle: () => void
}

export default function FullPositionCard({ pair, isOpen, onToggle, ...props }: FullPositionCardProps) {
  const { t } = useTranslation()
  const { balance, share, deposited } = usePoolPosition(pair)
  const currency0 = unwrappedToken(pair.token0)
  const currency1 = unwrappedToken(pair.token1)
  const shareText = share?.toFixed(2)

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' && event.key !== ' ') return
    // Space would scroll the page.
    event.preventDefault()
    onToggle()
  }

  return (
    <Card style={{ borderRadius: '12px' }} {...props}>
      <Flex
        justifyContent="space-between"
        role="button"
        tabIndex={0}
        aria-expanded={isOpen}
        onClick={onToggle}
        onKeyDown={handleKeyDown}
        p="16px"
        style={{ cursor: 'pointer' }}
      >
        <Flex flexDirection="column">
          <Flex alignItems="center" mb="4px">
            <DoubleCurrencyLogo currency0={currency0} currency1={currency1} size={20} />
            <Text bold ml="8px">
              {currency0.symbol}/{currency1.symbol}
            </Text>
          </Flex>
          <Text fontSize="14px" color="textSubtle">
            {balance?.toSignificant(4)}
          </Text>
        </Flex>
        {isOpen ? <ChevronUpIcon /> : <ChevronDownIcon />}
      </Flex>

      {isOpen && (
        <AutoColumn gap="8px" style={{ padding: '16px' }}>
          {[currency0, currency1].map((currency, index) => (
            <PooledRow
              key={currency.wrapped.address}
              label={
                <RowFixed>
                  <CurrencyLogo size="20px" currency={currency} />
                  <Text color="textSubtle" ml="4px">
                    {t('Pooled %asset%', { asset: currency.symbol })}
                  </Text>
                </RowFixed>
              }
              amount={deposited[index]}
            />
          ))}

          <FixedHeightRow>
            <Text color="textSubtle">{t('Share of Pool')}</Text>
            <Text>{shareText ? `${shareText === '0.00' ? '<0.01' : shareText}%` : '-'}</Text>
          </FixedHeightRow>

          {balance && balance.quotient > 0n && (
            <Flex flexDirection="column">
              <Button
                as={Link}
                to={`/remove/${currencyId(currency0)}/${currencyId(currency1)}`}
                variant="primary"
                width="100%"
                mb="8px"
              >
                {t('Remove')}
              </Button>
              <Button
                as={Link}
                to={`/add/${currencyId(currency0)}/${currencyId(currency1)}`}
                variant="text"
                startIcon={<AddIcon color="primary" />}
                width="100%"
              >
                {t('Add liquidity instead')}
              </Button>
            </Flex>
          )}
        </AutoColumn>
      )}
    </Card>
  )
}
