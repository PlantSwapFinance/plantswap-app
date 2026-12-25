import React, { useEffect, useRef, useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import styled from 'styled-components'
import BigNumber from 'bignumber.js'
import { parseUnits, formatUnits } from 'ethers'
import { Box, Text, Input, Flex, Message, Button, ButtonMenu, ButtonMenuItem } from '@plantswap/uikit'
import Page from 'views/Page'
import { AppBody, AppHeader } from 'components/App'
import ConnectWalletButton from 'components/ConnectWalletButton'
import { useTranslation } from 'contexts/Localization'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import useToast from 'hooks/useToast'
import useApproveConfirmTransaction from 'hooks/useApproveConfirmTransaction'
import { useERC20, useFixedPriceSale } from 'hooks/useContract'
import { usePlantBusdPrice } from 'hooks/useBUSDPrice'
import { hasSufficientAllowance } from 'utils/contractHelpers'
import ApproveConfirmButtons from '../../Profile/components/ApproveConfirmButtons'
import { getPayeeName } from './payees'
import FarmStand, { Purchase } from './stand/FarmStand'
import useComparisonText, { ComparisonText } from './useComparisonText'
import useFixedPriceSaleData, {
  FixedPriceSaleData,
  isFixedPriceSaleConfigured,
  PaymentTokenOption,
  SalePayee,
  usePaymentBalance,
  useQuoteIn,
} from './useFixedPriceSale'
import useSaleComparison, { SaleComparison } from './useSaleComparison'

const SALE_TOKEN_DECIMALS = 18

/** Stablecoins shown, greyed out, while the sale is not live yet */
const PREVIEW_PAYMENT_SYMBOLS = ['BUSD', 'USDT', 'USDC']

/** Default to the contract's default stablecoin, or the first one still accepted */
const pickDefaultPaymentToken = (data: FixedPriceSaleData): string | undefined => {
  const isDefaultEnabled = data.paymentTokens.some(
    (p) => p.enabled && p.address.toLowerCase() === data.defaultPaymentToken.toLowerCase(),
  )
  if (isDefaultEnabled) return data.defaultPaymentToken
  return data.paymentTokens.find((p) => p.enabled)?.address
}

const parseAmount = (value: string): bigint | null => {
  try {
    if (!value || Number(value) <= 0) return null
    return parseUnits(value, SALE_TOKEN_DECIMALS)
  } catch {
    return null
  }
}

const formatAmount = (raw: bigint, { decimals, symbol }: PaymentTokenOption): string =>
  `${Number(formatUnits(raw, decimals)).toLocaleString(undefined, { maximumFractionDigits: 6 })} ${symbol}`

/** The form where it always is, and the stand on its right, or below it where there is no room. */
const Layout = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: center;
  gap: 24px;
  width: 100%;
`

const DealBox = styled.div<{ $good?: boolean }>`
  margin-bottom: 16px;
  padding: 8px 12px;
  border-left: 4px solid ${({ theme, $good }) => ($good ? theme.colors.success : theme.colors.textSubtle)};
  border-radius: 4px;
  background: ${({ theme }) => theme.colors.background};
`

const SwapLink = styled(RouterLink)`
  color: ${({ theme }) => theme.colors.text};
  font-size: 14px;
  font-weight: 600;
  text-decoration: underline;
`

/** Always one line high, so an answer that arrives does not move the buttons. */
const Verdict = styled(Text)`
  min-height: 24px;
  margin-bottom: 16px;
  font-size: 14px;
  font-weight: 600;
  text-align: right;
`

const ScreenReaderOnly = styled.span`
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
`

interface SaleFormProps {
  loading?: boolean
  saleSymbol?: string
  /** Stablecoins the buyer can pick from */
  paymentOptions: Pick<PaymentTokenOption, 'symbol' | 'enabled'>[]
  selectedPayment: number
  onSelectPayment: (index: number) => void
  /** USD per whole sale token */
  price?: number
  market?: number
  /** The fixed price against the market. Missing while the sale is not live. */
  comparison?: SaleComparison
  comparisonText?: ComparisonText
  /** What the market asks for the amount typed */
  marketCostLabel?: string
  /** The swap page, filled in with the amount typed */
  swapPath?: string
  available?: number
  /** Wallet balance of the selected stablecoin, formatted with its symbol */
  balanceLabel?: string
  onMax?: () => void
  walletLimit?: number
  payees?: SalePayee[]
  saleOpen?: boolean
  amount: string
  onAmountChange: (value: string) => void
  costLabel: string
  error?: string
  connected: boolean
  /** Whole form is greyed out and the buttons cannot be pressed */
  disabled?: boolean
  /** A transaction is pending: inputs are locked */
  busy?: boolean
  /** Approve and buy buttons, rendered once a wallet is connected */
  actions: React.ReactNode
}

// Purely presentational: the same layout is used for the live sale and for the "not live yet" preview.
const SaleForm: React.FC<SaleFormProps> = ({
  loading,
  saleSymbol = 'PLANT',
  paymentOptions,
  selectedPayment,
  onSelectPayment,
  price,
  market,
  comparison,
  comparisonText,
  marketCostLabel,
  swapPath,
  available,
  balanceLabel,
  onMax,
  walletLimit,
  payees,
  saleOpen = true,
  amount,
  onAmountChange,
  costLabel,
  error,
  connected,
  disabled,
  busy,
  actions,
}) => {
  const { t } = useTranslation()
  const dash = '-'
  return (
    <Box p="16px">
      {loading ? (
        <Text>{t('Loading...')}</Text>
      ) : (
        <>
          <Flex justifyContent="space-between" mb="8px">
            <Text color="textSubtle">{t('Fixed price')}</Text>
            <Text bold>{price !== undefined ? `$${price} / ${saleSymbol}` : dash}</Text>
          </Flex>
          <Flex justifyContent="space-between" mb="8px">
            <Text color="textSubtle">{t('Market price')}</Text>
            <Text>{market ? `$${market.toFixed(6)}` : dash}</Text>
          </Flex>
          <Flex justifyContent="space-between" mb={walletLimit !== undefined ? '8px' : '16px'}>
            <Text color="textSubtle">{t('Available')}</Text>
            <Text>{available !== undefined ? `${available.toLocaleString()} ${saleSymbol}` : dash}</Text>
          </Flex>
          {walletLimit !== undefined && (
            <Flex justifyContent="space-between" mb="16px">
              <Text color="textSubtle">{t('Left for your wallet')}</Text>
              <Text>{`${walletLimit.toLocaleString()} ${saleSymbol}`}</Text>
            </Flex>
          )}
          {comparisonText && (
            <DealBox $good={saleOpen && comparison?.deal?.kind === 'always'}>
              <Text fontSize="14px">{comparisonText.deal}</Text>
              {comparisonText.suggestSwap && swapPath && (
                <SwapLink to={swapPath}>{t('Buy %symbol% on Swap', { symbol: saleSymbol })}</SwapLink>
              )}
            </DealBox>
          )}
          {!saleOpen && (
            <Message variant="warning" mb="16px">
              <Text>{t('The sale is currently closed.')}</Text>
            </Message>
          )}
          <Text color="textSubtle" mb="4px">
            {t('Pay with')}
          </Text>
          <Box mb="16px">
            <ButtonMenu
              activeIndex={selectedPayment}
              onItemClick={(index: number) => onSelectPayment(index)}
              scale="sm"
              variant="subtle"
              fullWidth
            >
              {paymentOptions.map((option) => (
                <ButtonMenuItem key={option.symbol} disabled={disabled || busy || !option.enabled}>
                  {option.symbol}
                </ButtonMenuItem>
              ))}
            </ButtonMenu>
          </Box>
          <Flex justifyContent="space-between" alignItems="center" mb="4px">
            <Text color="textSubtle">{t('Amount of %symbol% to buy', { symbol: saleSymbol })}</Text>
            {balanceLabel && (
              <Text fontSize="14px" color="textSubtle">
                {t('Balance: %amount%', { amount: balanceLabel })}
              </Text>
            )}
          </Flex>
          <Input
            type="number"
            min="0"
            inputMode="decimal"
            placeholder="0.0"
            value={amount}
            onChange={(e) => onAmountChange(e.target.value)}
            disabled={disabled || busy}
          />
          {onMax && (
            <Flex justifyContent="flex-end" mt="8px">
              <Button scale="xs" variant="secondary" onClick={onMax} disabled={disabled || busy}>
                {t('Max')}
              </Button>
            </Flex>
          )}
          <Flex justifyContent="space-between" mt="8px" mb="4px">
            <Text color="textSubtle">{t('You pay')}</Text>
            <Text bold>{costLabel}</Text>
          </Flex>
          {comparisonText && (
            <>
              <Flex justifyContent="space-between" mb="4px">
                <Text color="textSubtle">{t('On the market, before gas')}</Text>
                <Text>{marketCostLabel ?? dash}</Text>
              </Flex>
              <Verdict color={comparison?.result?.winner === 'sale' ? 'success' : 'text'} data-testid="verdict">
                {comparisonText.verdict}
              </Verdict>
              <ScreenReaderOnly aria-live="polite">{comparisonText.announcement}</ScreenReaderOnly>
            </>
          )}
          {error && (
            <Text color="failure" mb="8px">
              {error}
            </Text>
          )}
          {connected ? actions : <ConnectWalletButton width="100%" />}
          {payees && payees.length > 0 && (
            <Box mt="16px">
              <Text color="textSubtle" fontSize="12px" mb="4px">
                {t('Where your payment goes')}
              </Text>
              {payees.map((payee) => (
                <Flex key={payee.account} justifyContent="space-between">
                  <Text fontSize="12px" color="textSubtle">
                    {getPayeeName(payee.account, t)}
                  </Text>
                  <Text fontSize="12px">{`${payee.bps / 100}%`}</Text>
                </Flex>
              ))}
            </Box>
          )}
        </>
      )}
    </Box>
  )
}

interface BuyActionsProps {
  paymentToken: string
  tokenAmount: bigint | null
  cost: bigint | null
  canBuy: boolean
  onBusyChange: (busy: boolean) => void
  onSuccess: () => void
}

// Remounted (keyed) for every stablecoin and cost, so the allowance is always checked for the token and amount shown.
const BuyActions: React.FC<BuyActionsProps> = ({
  paymentToken,
  tokenAmount,
  cost,
  canBuy,
  onBusyChange,
  onSuccess,
}) => {
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()
  const sale = useFixedPriceSale()
  const paymentContract = useERC20(paymentToken)

  const { isApproving, isApproved, isConfirming, handleApprove, handleConfirm } = useApproveConfirmTransaction({
    onRequiresApproval: async () =>
      hasSufficientAllowance(paymentContract, account, String(sale.target), new BigNumber((cost ?? 0n).toString())),
    onApprove: () => paymentContract.approve(String(sale.target), cost ?? 0n),
    // maxCost = the quoted cost: if the price changes before the transaction is mined, it reverts instead of overcharging.
    onConfirm: () => sale.buyWith(paymentToken, tokenAmount, cost),
    onSuccess,
  })

  useEffect(() => {
    onBusyChange(isApproving || isConfirming)
  }, [isApproving, isConfirming, onBusyChange])
  useEffect(() => () => onBusyChange(false), [onBusyChange])

  return (
    <ApproveConfirmButtons
      isApproveDisabled={!canBuy || isApproved || isApproving || isConfirming}
      isApproving={isApproving}
      isConfirmDisabled={!canBuy || !isApproved || isConfirming}
      isConfirming={isConfirming}
      onApprove={handleApprove}
      onConfirm={handleConfirm}
      confirmLabel={t('Buy')}
    />
  )
}

const SaleCard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { t } = useTranslation()
  return (
    <AppBody>
      <AppHeader
        headingAs="h1"
        title={t('Buy at a fixed price')}
        subtitle={t('Tokens sold by the foundation at a fixed price: no slippage, no pressure on the pools')}
        noConfig
      />
      {children}
    </AppBody>
  )
}

const LiveSale: React.FC = () => {
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()
  const { toastSuccess } = useToast()
  const data = useFixedPriceSaleData(account)
  const quoteIn = useQuoteIn()
  const marketPrice = usePlantBusdPrice()

  const [amount, setAmount] = useState('')
  const [selectedToken, setSelectedToken] = useState<string | undefined>()
  const [quote, setQuote] = useState<{ key: string; cost: bigint | null } | null>(null)
  const [purchase, setPurchase] = useState<Purchase | null>(null)
  const purchaseCount = useRef(0)
  const [busy, setBusy] = useState(false)
  const tokenAmount = parseAmount(amount)

  // Keep the selection valid: preselect the default stablecoin, and move off one the owner disabled.
  useEffect(() => {
    if (!data) return
    const current = data.paymentTokens.find((p) => p.address === selectedToken)
    if (!current?.enabled) setSelectedToken(pickDefaultPaymentToken(data))
  }, [data, selectedToken])

  const payment = data?.paymentTokens.find((p) => p.address === selectedToken)
  const rawBalance = usePaymentBalance(selectedToken, account)
  const balance = rawBalance !== undefined && payment ? Number(formatUnits(rawBalance, payment.decimals)) : undefined

  // Exact cost comes from the contract so the UI always matches what will be charged. A quote is only used for the
  // amount, stablecoin and price it was made for.
  const quoteKey = `${amount} ${selectedToken} ${data?.rawPrice}`
  const cost = quote?.key === quoteKey ? quote.cost : null
  const costFailed = quote?.key === quoteKey && quote.cost === null
  useEffect(() => {
    let cancelled = false
    if (!tokenAmount || !selectedToken) return undefined
    quoteIn(selectedToken, tokenAmount)
      .then((c) => !cancelled && setQuote({ key: quoteKey, cost: c }))
      .catch(() => !cancelled && setQuote({ key: quoteKey, cost: null }))
    return () => {
      cancelled = true
    }
    // A failed quote is tried again with every refresh of the sale.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quoteKey, costFailed ? data : null])

  const market = marketPrice ? Number(marketPrice.toSignificant(8)) : undefined

  const exceedsStock = Boolean(data && tokenAmount && Number(amount) > data.tokensRemaining)
  const exceedsLimit = Boolean(data && data.maxPerPurchase > 0 && tokenAmount && Number(amount) > data.maxPerPurchase)
  const exceedsWallet = Boolean(
    data?.remainingForWallet !== undefined && tokenAmount && Number(amount) > data.remainingForWallet,
  )
  const insufficientBalance = Boolean(payment && cost !== null && rawBalance !== undefined && cost > rawBalance)
  const canBuy = Boolean(
    data?.saleOpen &&
    payment?.enabled &&
    tokenAmount &&
    cost &&
    !exceedsStock &&
    !exceedsLimit &&
    !exceedsWallet &&
    !insufficientBalance,
  )
  // The most this buyer can take, whatever is in the wallet
  const limit = data
    ? Math.min(
        data.tokensRemaining,
        data.maxPerPurchase > 0 ? data.maxPerPurchase : Infinity,
        data.remainingForWallet ?? Infinity,
      )
    : 0
  const comparison = useSaleComparison({ data, payment, tokenAmount, limit, cost, costFailed })
  const comparisonText = useComparisonText({
    comparison,
    saleSymbol: data?.saleSymbol ?? 'PLANT',
    paymentSymbol: payment?.symbol ?? '',
    paymentDecimals: payment?.decimals ?? 18,
    isLimited: Boolean(data && limit < data.tokensRemaining),
  })
  const swapPath =
    payment && data
      ? `/swap?inputCurrency=${payment.address}&outputCurrency=${data.saleToken}${
          tokenAmount ? `&exactField=output&exactAmount=${amount}` : ''
        }`
      : undefined

  // Largest amount the wallet can afford, capped by stock, the per-purchase limit and the wallet limit
  const handleMax = () => {
    if (!data || balance === undefined || data.price <= 0) return
    const max = Math.min(balance / data.price, limit)
    setAmount(max > 0 ? (Math.floor(max * 1e6) / 1e6).toString() : '')
  }

  const costLabel = cost !== null && payment ? formatAmount(cost, payment) : '-'
  const isMarketCostShown =
    comparison.marketCost !== undefined && !['updating', 'unavailable'].includes(comparison.status)
  const marketCostLabel = isMarketCostShown && payment ? formatAmount(comparison.marketCost!, payment) : '-'

  let error: string | undefined
  if (insufficientBalance) error = t('Insufficient %symbol% balance.', { symbol: payment?.symbol })
  else if (exceedsStock) error = t('Not enough tokens left in the sale.')
  else if (exceedsLimit)
    error = t('Maximum %max% %symbol% per purchase.', { max: data?.maxPerPurchase, symbol: data?.saleSymbol })
  else if (exceedsWallet)
    error = t('Your wallet can buy %max% %symbol% more.', { max: data?.remainingForWallet, symbol: data?.saleSymbol })

  const handleSuccess = () => {
    toastSuccess(
      t('Purchase complete'),
      t('%amount% %symbol% sent to your wallet', { amount, symbol: data?.saleSymbol }),
    )
    if (cost !== null && payment && data) {
      purchaseCount.current += 1
      setPurchase({
        id: purchaseCount.current,
        cost: Number(formatUnits(cost, payment.decimals)),
        paymentSymbol: payment.symbol,
        payees: data.payees,
      })
    }
    setAmount('')
  }

  const paymentOptions = data?.paymentTokens ?? []
  const selectedIndex = Math.max(
    0,
    paymentOptions.findIndex((p) => p.address === selectedToken),
  )

  const form = (
    <SaleForm
      loading={!data}
      saleSymbol={data?.saleSymbol}
      paymentOptions={paymentOptions}
      selectedPayment={selectedIndex}
      onSelectPayment={(index) => setSelectedToken(paymentOptions[index]?.address)}
      price={data?.price}
      market={market}
      comparison={comparison}
      comparisonText={comparisonText}
      marketCostLabel={marketCostLabel}
      swapPath={swapPath}
      available={data?.tokensRemaining}
      balanceLabel={
        account && balance !== undefined && payment
          ? `${balance.toLocaleString(undefined, { maximumFractionDigits: 4 })} ${payment.symbol}`
          : undefined
      }
      onMax={account && balance !== undefined ? handleMax : undefined}
      walletLimit={data?.remainingForWallet}
      payees={data?.payees}
      saleOpen={data?.saleOpen}
      amount={amount}
      onAmountChange={setAmount}
      costLabel={costLabel}
      error={error}
      connected={Boolean(account)}
      busy={busy}
      actions={
        selectedToken ? (
          <BuyActions
            key={`${selectedToken}-${cost ?? ''}`}
            paymentToken={selectedToken}
            tokenAmount={tokenAmount}
            cost={cost}
            canBuy={canBuy}
            onBusyChange={setBusy}
            onSuccess={handleSuccess}
          />
        ) : null
      }
    />
  )

  return (
    <Layout>
      <SaleCard>{form}</SaleCard>
      <FarmStand
        saleSymbol={data?.saleSymbol ?? 'PLANT'}
        payment={payment}
        payees={data?.payees}
        stock={data?.tokensRemaining}
        limit={limit}
        amount={amount}
        onAmountChange={setAmount}
        comparison={comparison}
        text={comparisonText}
        cost={cost}
        purchase={purchase}
        locked={busy || !data?.saleOpen}
      />
    </Layout>
  )
}

// Shown while no sale contract is configured: same layout, nothing can be pressed.
const PreviewSale: React.FC = () => {
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()
  return (
    <SaleForm
      paymentOptions={PREVIEW_PAYMENT_SYMBOLS.map((symbol) => ({ symbol, enabled: true }))}
      selectedPayment={0}
      onSelectPayment={() => undefined}
      amount=""
      onAmountChange={() => undefined}
      costLabel="-"
      connected={Boolean(account)}
      disabled
      actions={
        <ApproveConfirmButtons
          isApproveDisabled
          isApproving={false}
          isConfirmDisabled
          isConfirming={false}
          onApprove={() => undefined}
          onConfirm={() => undefined}
          confirmLabel={t('Buy')}
        />
      }
    />
  )
}

const FoundationBuy: React.FC = () => {
  const { t } = useTranslation()
  return (
    <Page>
      {isFixedPriceSaleConfigured() ? (
        <LiveSale />
      ) : (
        <SaleCard>
          <Box p="16px" pb="0">
            <Message variant="warning">
              <Text>{t('The fixed price sale is not live yet. Come back soon!')}</Text>
            </Message>
          </Box>
          <PreviewSale />
        </SaleCard>
      )}
    </Page>
  )
}

export default FoundationBuy
