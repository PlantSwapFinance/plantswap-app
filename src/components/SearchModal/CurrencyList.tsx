import { CSSProperties, RefObject, useMemo } from 'react'
import type { Currency, CurrencyAmount } from '@pancakeswap/sdk'
import { Token } from '@pancakeswap/sdk'
import { Ether } from 'constants/ether'
import currencyEquals from 'utils/currencyEquals'
import { Text } from '@plantswap/uikit'
import styled from 'styled-components'
import { List, type ListImperativeAPI, type RowComponentProps } from 'react-window'
import { wrappedCurrency } from 'utils/wrappedCurrency'
import { LightGreyCard } from 'components/Card'
import QuestionHelper from 'components/QuestionHelper'
import { useTranslation } from 'contexts/Localization'
import type { ContextApi } from 'contexts/Localization/types'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import { useCombinedActiveList } from '../../state/lists/hooks'
import { useCurrencyBalance } from '../../state/wallet/hooks'
import { useIsUserAddedToken, useAllInactiveTokens } from '../../hooks/Tokens'
import Column from '../Layout/Column'
import { RowFixed, RowBetween } from '../Layout/Row'
import { CurrencyLogo } from '../Logo'
import CircleLoader from '../Loader/CircleLoader'
import { isTokenOnList } from '../../utils'
import ImportRow from './ImportRow'
import { getCurrencyRows } from './currencyRows'

function currencyKey(currency: Currency | undefined): string {
  return currency instanceof Token ? currency.address : currency === Ether ? 'Ether' : ''
}

const StyledBalanceText = styled(Text)`
  white-space: nowrap;
  overflow: hidden;
  max-width: 5rem;
  text-overflow: ellipsis;
`

const FixedContentRow = styled.div`
  padding: 4px 20px;
  height: 56px;
  display: grid;
  grid-gap: 16px;
  align-items: center;
`

function Balance({ balance }: { balance: CurrencyAmount<Currency> }) {
  return <StyledBalanceText title={balance.toExact()}>{balance.toSignificant(4)}</StyledBalanceText>
}

const MenuItem = styled(RowBetween)<{ disabled: boolean; selected: boolean }>`
  padding: 4px 20px;
  height: 56px;
  display: grid;
  grid-template-columns: auto minmax(auto, 1fr) minmax(0, 72px);
  grid-gap: 8px;
  cursor: ${({ disabled }) => !disabled && 'pointer'};
  pointer-events: ${({ disabled }) => disabled && 'none'};
  :hover {
    background-color: ${({ theme, disabled }) => !disabled && theme.colors.background};
  }
  opacity: ${({ disabled, selected }) => (disabled || selected ? 0.5 : 1)};
`

function CurrencyRow({
  currency,
  onSelect,
  isSelected,
  otherSelected,
  style,
}: {
  currency: Currency
  onSelect: () => void
  isSelected: boolean
  otherSelected: boolean
  style: CSSProperties
}) {
  const { account } = useActiveWeb3React()
  const { t } = useTranslation()
  const key = currencyKey(currency)
  const selectedTokenList = useCombinedActiveList()
  const isOnSelectedList = isTokenOnList(selectedTokenList, currency)
  const customAdded = useIsUserAddedToken(currency)
  const balance = useCurrencyBalance(account ?? undefined, currency)

  // only show add or remove buttons if not on selected list
  return (
    <MenuItem
      style={style}
      className={`token-item-${key}`}
      onClick={() => (isSelected ? null : onSelect())}
      disabled={isSelected}
      selected={otherSelected}
    >
      <CurrencyLogo currency={currency} size="24px" />
      <Column>
        <Text bold>{currency.symbol}</Text>
        <Text color="textSubtle" small ellipsis maxWidth="200px">
          {!isOnSelectedList && customAdded && `${t('Added by user')} •`} {currency.name}
        </Text>
      </Column>
      <RowFixed style={{ justifySelf: 'flex-end' }}>
        {balance ? <Balance balance={balance} /> : account ? <CircleLoader /> : null}
      </RowFixed>
    </MenuItem>
  )
}

type RowProps = {
  rows: (Currency | undefined)[]
  selectedCurrency?: Currency | null
  otherCurrency?: Currency | null
  onCurrencySelect: (currency: Currency) => void
  showImportView: () => void
  setImportToken: (token: Token) => void
  chainId: number
  inactiveTokens: { [address: string]: Token }
  t: ContextApi['t']
}

const rowKey = (index: number, { rows }: RowProps) => currencyKey(rows[index])

function CurrencyListRow({
  index,
  style,
  rows,
  selectedCurrency,
  otherCurrency,
  onCurrencySelect,
  showImportView,
  setImportToken,
  chainId,
  inactiveTokens,
  t,
}: RowComponentProps<RowProps>) {
  const currency = rows[index]

  // The row without a currency is the divider over the inactive lists
  if (!currency) {
    return (
      <FixedContentRow style={style}>
        <LightGreyCard padding="8px 12px" borderRadius="8px">
          <RowBetween>
            <Text small>{t('Expanded results from inactive Token Lists')}</Text>
            <QuestionHelper
              text={t(
                "Tokens from inactive lists. Import specific tokens below or click 'Manage' to activate more lists.",
              )}
              ml="4px"
            />
          </RowBetween>
        </LightGreyCard>
      </FixedContentRow>
    )
  }

  const isSelected = Boolean(selectedCurrency && currencyEquals(selectedCurrency, currency))
  const otherSelected = Boolean(otherCurrency && currencyEquals(otherCurrency, currency))
  const handleSelect = () => onCurrencySelect(currency)

  const token = wrappedCurrency(currency, chainId)

  if (token && token.address in inactiveTokens) {
    return <ImportRow style={style} token={token} showImportView={showImportView} setImportToken={setImportToken} dim />
  }
  return (
    <CurrencyRow
      style={style}
      currency={currency}
      isSelected={isSelected}
      onSelect={handleSelect}
      otherSelected={otherSelected}
    />
  )
}

export default function CurrencyList({
  height,
  currencies,
  inactiveMatches,
  selectedCurrency,
  onCurrencySelect,
  otherCurrency,
  listRef,
  showETH,
  showImportView,
  setImportToken,
}: {
  height: number
  currencies: Currency[]
  /** Tokens from inactive lists that match the search. */
  inactiveMatches: Token[]
  selectedCurrency?: Currency | null
  onCurrencySelect: (currency: Currency) => void
  otherCurrency?: Currency | null
  listRef?: RefObject<ListImperativeAPI | null>
  showETH: boolean
  showImportView: () => void
  setImportToken: (token: Token) => void
}) {
  const { chainId } = useActiveWeb3React()
  const { t } = useTranslation()
  const inactiveTokens = useAllInactiveTokens()
  const rows = useMemo(
    () => getCurrencyRows({ currencies, inactiveTokens: inactiveMatches, showETH }),
    [currencies, inactiveMatches, showETH],
  )

  return (
    <List
      listRef={listRef}
      style={{ height, width: '100%' }}
      rowComponent={CurrencyListRow}
      rowCount={rows.length}
      rowHeight={56}
      rowKey={rowKey}
      rowProps={{
        rows,
        selectedCurrency,
        otherCurrency,
        onCurrencySelect,
        showImportView,
        setImportToken,
        chainId,
        inactiveTokens,
        t,
      }}
    />
  )
}
