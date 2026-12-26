import React, { useState } from 'react'
import styled from 'styled-components'
import {
  BinanceIcon,
  Button,
  Card,
  CardBody,
  Flex,
  Heading,
  Input,
  LinkExternal,
  Message,
  Skeleton,
  Text,
  Toggle,
} from '@plantswap/uikit'
import Logo from 'components/Logo/Logo'
import { useTranslation } from 'contexts/Localization'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import usePersistState from 'hooks/usePersistState'
import { getBscScanLink, isAddress } from 'utils'
import getTokenLogoURL from 'utils/getTokenLogoURL'
import FundTable from '../components/FundTable'
import SortableHeader, { useSort } from '../components/SortableHeader'
import { formatAmount, formatUsd, sameAddress } from './format'
import { isPlant, usePlantQuotes, useUsdValues } from './routerQuotes'
import { getSplit, isNative, SortKey, sortTokens } from './tokenRows'
import useFundTransfers, { Step } from './useFundTransfers'
import type { TokenBalance } from './useWalletTokenBalances'
import { isInfoOnly, Mode } from './wallets'

/** Balances under this USD value are hidden while "hide small balances" is on. */
const MIN_VISIBLE_USD = 0.01

/** The columns between the balance and the actions. */
const MODE_COLUMNS: Record<Mode, { key: SortKey; icon: string; label: string }[]> = {
  [Mode.DEVELOPMENT_FUND]: [
    { key: 'burn', icon: '🔥', label: 'Burn' },
    { key: 'trees', icon: '🌲', label: 'Trees' },
    { key: 'treasury', icon: '💸', label: 'Treasury' },
    { key: 'buys', icon: '🔁', label: 'Buys' },
  ],
  [Mode.BURN]: [{ key: 'burned', icon: '🔥', label: 'PLANT burned' }],
  [Mode.TREE_PLANTING]: [],
  [Mode.OPERATING_EXPENSES]: [],
}

const getLogoSrcs = (address: string) => [
  `/images/tokens/${address}.svg`,
  `/images/tokens/${address}.png`,
  getTokenLogoURL(address),
]

const TokenIcon: React.FC<{ token: TokenBalance }> = ({ token }) => {
  if (isNative(token)) return <BinanceIcon width="24px" />
  return (
    <Flex>
      {token.logos.map((address, i) => (
        <TokenLogo
          key={address}
          srcs={getLogoSrcs(address)}
          alt={`${token.symbol} logo`}
          width="24px"
          height="24px"
          style={i > 0 ? { marginLeft: '-8px' } : undefined}
        />
      ))}
    </Flex>
  )
}

/** Adds a token to the ones whose balance is read. */
const AddTokenForm: React.FC<{ onAdd: (address: string) => void }> = ({ onAdd }) => {
  const { t } = useTranslation()
  const [input, setInput] = useState('')
  const address = isAddress(input)

  return (
    <>
      <Text bold mt="24px" mb="8px">
        {t('Token not listed? Add its address')}
      </Text>
      <Flex style={{ gap: '8px' }}>
        <Input
          value={input}
          placeholder="0x…"
          aria-label={t('Token not listed? Add its address')}
          onChange={(e) => setInput(e.target.value.trim())}
        />
        <Button
          scale="md"
          disabled={!address}
          onClick={() => {
            if (!address) return
            onAdd(address)
            setInput('')
          }}
        >
          {t('Add')}
        </Button>
      </Flex>
    </>
  )
}

interface TokensHeldCardProps {
  mode: Mode
  wallet: string
  balances: TokenBalance[]
  isLoading: boolean
  failed: boolean
  onRefresh: () => void
  onAddToken: (address: string) => void
}

/** The tokens of the selected wallet, with the split, swap and burn its owner can send. */
const TokensHeldCard: React.FC<TokensHeldCardProps> = ({
  mode,
  wallet,
  balances,
  isLoading,
  failed,
  onRefresh,
  onAddToken,
}) => {
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()
  const { sendSteps, pendingSteps, busyToken } = useFundTransfers(onRefresh)
  const { sort, onSort } = useSort<SortKey>({ key: 'token', direction: 'asc' }, (key) =>
    key === 'token' ? 'asc' : 'desc',
  )
  const [hideSmall, setHideSmall] = usePersistState(true, { localStorageKey: 'plantswap_fund_split_hide_small' })
  const readOnly = isInfoOnly(mode)
  const { values: usdValues, loaded: pricesLoaded } = useUsdValues(balances)
  const plantQuotes = usePlantQuotes(balances, !readOnly)

  // Hide only once prices are in, and never a token whose split is half done.
  const visibleBalances =
    hideSmall && pricesLoaded
      ? balances.filter(
          (token) => (usdValues[token.address] ?? 0) >= MIN_VISIBLE_USD || pendingSteps[token.address]?.length,
        )
      : balances
  const hiddenCount = balances.length - visibleBalances.length

  const handleSplit = (token: TokenBalance) => {
    const pending = pendingSteps[token.address]
    if (pending?.length) {
      sendSteps(token, pending)
      return
    }
    const { burn, trees, treasury } = getSplit(token)
    const steps: Step[] = [
      { kind: 'toBurnWallet' as const, amount: burn },
      { kind: 'trees' as const, amount: trees },
      { kind: 'toTreasury' as const, amount: treasury },
    ].filter((step) => step.amount > 0n)
    if (steps.length) sendSteps(token, steps)
  }

  const handleBuyPlant = (token: TokenBalance) => sendSteps(token, [{ kind: 'buyPlant', amount: token.balance }])

  const handleBurn = (token: TokenBalance) =>
    sendSteps(token, [{ kind: isPlant(token) ? 'burn' : 'buyAndBurn', amount: token.balance }])

  /** The PLANT a token's balance buys, or why it cannot. */
  const renderPlantQuote = (token: TokenBalance) => {
    if (token.isLp) return <Text color="textSubtle">{t('Remove liquidity first')}</Text>
    const quote = plantQuotes[token.address]
    if (quote === undefined) return <Skeleton width="80px" height="16px" />
    if (quote === null) return <Text color="textSubtle">{t('No route to PLANT')}</Text>
    return `≈ ${formatAmount(quote.amountOut, 18)} PLANT`
  }

  const renderActions = (token: TokenBalance) => {
    if (!account || isNative(token)) return null
    const isBusy = busyToken === token.address
    const isResuming = pendingSteps[token.address]?.length > 0
    const disabled = !sameAddress(account, wallet) || busyToken !== null || (!isResuming && token.balance === 0n)
    const canBuy = Boolean(plantQuotes[token.address])
    if (mode === Mode.BURN) {
      const label = isPlant(token) ? t('Burn') : t('Buy PLANT & burn')
      return (
        <Button
          scale="sm"
          onClick={() => handleBurn(token)}
          disabled={disabled || !(isPlant(token) || canBuy)}
          isLoading={isBusy}
        >
          {isBusy ? t('Burning') : label}
        </Button>
      )
    }
    // A token other than PLANT can be split as it is or swapped for PLANT first: the wallet owner chooses.
    // Buying is offered only while no split of the token is half done.
    const label = isResuming ? t('Resume split') : t('Split')
    return (
      <Flex style={{ gap: '8px' }}>
        <Button scale="sm" onClick={() => handleSplit(token)} disabled={disabled} isLoading={isBusy}>
          {isBusy ? t('Sending') : label}
        </Button>
        {!isPlant(token) && !isResuming && (
          <Button scale="sm" variant="secondary" onClick={() => handleBuyPlant(token)} disabled={disabled || !canBuy}>
            {t('Buy PLANT')}
          </Button>
        )}
      </Flex>
    )
  }

  const renderCell = (token: TokenBalance, key: SortKey) => {
    if (key === 'burn' || key === 'trees' || key === 'treasury') {
      return formatAmount(getSplit(token)[key], token.decimals)
    }
    if (!isPlant(token)) return renderPlantQuote(token)
    return key === 'burned' ? formatAmount(token.balance, token.decimals) : '—'
  }

  const columns = MODE_COLUMNS[mode]
  const smallValue = { value: formatUsd(MIN_VISIBLE_USD) }

  const renderTable = () => {
    if (isLoading && balances.length === 0) return <Skeleton height="120px" />
    if (visibleBalances.length === 0) {
      return (
        <Text>
          {balances.length === 0
            ? t('This wallet holds none of the known tokens.')
            : t('Every token this wallet holds is worth less than %value%.', smallValue)}
        </Text>
      )
    }
    return (
      <FundTable label={t('Tokens held')}>
        <thead>
          <tr>
            <SortableHeader label={t('Token')} sortKey="token" sort={sort} onSort={onSort} />
            <SortableHeader label={t('Balance')} sortKey="balance" sort={sort} onSort={onSort} />
            {columns.map(({ key, icon, label }) => (
              <SortableHeader key={key} label={`${icon} ${t(label)}`} sortKey={key} sort={sort} onSort={onSort} />
            ))}
            {!readOnly && <th aria-label={t('Actions')} />}
          </tr>
        </thead>
        <tbody>
          {sortTokens(visibleBalances, sort, usdValues, plantQuotes).map((token) => (
            <tr key={token.address}>
              <td>
                <Flex alignItems="center" style={{ gap: '8px' }}>
                  <TokenIcon token={token} />
                  {isNative(token) ? (
                    <Text bold>{token.symbol}</Text>
                  ) : (
                    <LinkExternal href={getBscScanLink(token.address, 'token')}>{token.symbol}</LinkExternal>
                  )}
                </Flex>
              </td>
              <td>
                {formatAmount(token.balance, token.decimals)}
                {usdValues[token.address] !== undefined && (
                  <UsdValue> ({formatUsd(usdValues[token.address])})</UsdValue>
                )}
              </td>
              {isNative(token) && !readOnly ? (
                <td colSpan={columns.length}>
                  <Text color="textSubtle">{t('Kept for gas')}</Text>
                </td>
              ) : (
                columns.map(({ key }) => <td key={key}>{renderCell(token, key)}</td>)
              )}
              {!readOnly && <td>{renderActions(token)}</td>}
            </tr>
          ))}
        </tbody>
      </FundTable>
    )
  }

  return (
    <Card mb="24px" id="tokens-held">
      <CardBody>
        <Flex justifyContent="space-between" alignItems="center" mb="16px" flexWrap="wrap" style={{ gap: '8px' }}>
          <Heading scale="md">{t('Tokens held')}</Heading>
          <Flex alignItems="center" style={{ gap: '12px' }}>
            <Flex as="label" alignItems="center" style={{ gap: '8px' }}>
              <Toggle scale="sm" checked={hideSmall} onChange={() => setHideSmall(!hideSmall)} />
              <Text small>{t('Hide tokens under %value%', smallValue)}</Text>
            </Flex>
            <Button scale="sm" variant="secondary" onClick={onRefresh}>
              {t('Refresh')}
            </Button>
          </Flex>
        </Flex>
        {failed && (
          <Message variant="danger" mb="16px">
            <Text>{t('Could not load the balances. Try refreshing.')}</Text>
          </Message>
        )}
        {renderTable()}
        {hiddenCount > 0 && (
          <Text color="textSubtle" small mt="8px">
            {t('%count% tokens under %value% hidden.', { count: hiddenCount, ...smallValue })}
          </Text>
        )}
        <AddTokenForm onAdd={onAddToken} />
      </CardBody>
    </Card>
  )
}

export default TokensHeldCard

const UsdValue = styled.span`
  color: ${({ theme }) => theme.colors.textSubtle};
`

const TokenLogo = styled(Logo)`
  border-radius: 50%;
  background: ${({ theme }) => theme.colors.background};
`
