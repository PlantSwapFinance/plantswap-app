import React, { useEffect, useMemo, useState } from 'react'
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
import useFixedPriceSaleData, {
  FixedPriceSaleData,
  isFixedPriceSaleConfigured,
  PaymentTokenOption,
  SalePayee,
  usePaymentBalance,
  useQuoteIn,
} from './useFixedPriceSale'

const SALE_TOKEN_DECIMALS = 18

/** Stablecoins shown, greyed out, while the sale is not live yet */
const PREVIEW_PAYMENT_SYMBOLS = ['BUSD', 'USDT', 'USDC']

/** Known sale payees (lowercase address -> label), so the split reads as purposes rather than addresses */
const PAYEE_LABELS: Record<string, string> = {
  '0xcab64a8d400fd7d9f563292e6135285fd9e54980': 'Foundation',
  '0xe5ea440ff25472b09ba31371bf154ed05f1d0182': 'Buy back & burn',
  '0x48ed3104659c4ae85ca655bb37b1e6737adc67b3': 'Operating expenses',
}

const shortAddress = (address: string) => `${address.slice(0, 6)}...${address.slice(-4)}`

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
  discount?: number
  available?: number
  /** Wallet balance of the selected stablecoin, formatted with its symbol */
  balanceLabel?: string
  onMax?: () => void
  /** Amount saved against the market price, formatted */
  savings?: string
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
  discount,
  available,
  balanceLabel,
  onMax,
  savings,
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
          <Flex justifyContent="space-between" mb="8px">
            <Text color="textSubtle">{t('Your discount')}</Text>
            <Text bold color={discount && discount > 0 ? 'success' : undefined}>
              {discount !== undefined && discount > 0 ? `${discount.toFixed(2)}%` : dash}
            </Text>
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
          <Flex justifyContent="space-between" mt="8px" mb={savings ? '4px' : '16px'}>
            <Text color="textSubtle">{t('You pay')}</Text>
            <Text bold>{costLabel}</Text>
          </Flex>
          {savings && (
            <Flex justifyContent="space-between" mb="16px">
              <Text color="textSubtle">{t('You save vs market')}</Text>
              <Text color="success">{savings}</Text>
            </Flex>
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
                    {PAYEE_LABELS[payee.account.toLowerCase()]
                      ? t(PAYEE_LABELS[payee.account.toLowerCase()])
                      : shortAddress(payee.account)}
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

const LiveSale: React.FC = () => {
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()
  const { toastSuccess } = useToast()
  const data = useFixedPriceSaleData(account)
  const quoteIn = useQuoteIn()
  const marketPrice = usePlantBusdPrice()

  const [amount, setAmount] = useState('')
  const [selectedToken, setSelectedToken] = useState<string | undefined>()
  const [cost, setCost] = useState<bigint | null>(null)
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

  // Exact cost comes from the contract so the UI always matches what will be charged.
  useEffect(() => {
    let cancelled = false
    setCost(null)
    if (!tokenAmount || !selectedToken) return undefined
    quoteIn(selectedToken, tokenAmount)
      .then((c) => !cancelled && setCost(c))
      .catch(() => !cancelled && setCost(null))
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [amount, selectedToken, data?.rawPrice])

  const market = marketPrice ? Number(marketPrice.toSignificant(8)) : undefined
  // price() is in USD, so it compares directly with the USD market price.
  const discount = market && data && market > 0 ? ((market - data.price) / market) * 100 : undefined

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
  const savingsNumber =
    market && data && Number(amount) > 0 && market > data.price ? (market - data.price) * Number(amount) : undefined

  // Largest amount the wallet can afford, capped by stock, the per-purchase limit and the wallet limit
  const handleMax = () => {
    if (!data || balance === undefined || data.price <= 0) return
    let max = Math.min(balance / data.price, data.tokensRemaining)
    if (data.maxPerPurchase > 0) max = Math.min(max, data.maxPerPurchase)
    if (data.remainingForWallet !== undefined) max = Math.min(max, data.remainingForWallet)
    setAmount(max > 0 ? (Math.floor(max * 1e6) / 1e6).toString() : '')
  }

  const costLabel = useMemo(
    () =>
      cost !== null && payment
        ? `${Number(formatUnits(cost, payment.decimals)).toLocaleString(undefined, {
            maximumFractionDigits: 6,
          })} ${payment.symbol}`
        : '-',
    [cost, payment],
  )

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
    setAmount('')
  }

  const paymentOptions = data?.paymentTokens ?? []
  const selectedIndex = Math.max(
    0,
    paymentOptions.findIndex((p) => p.address === selectedToken),
  )

  return (
    <SaleForm
      loading={!data}
      saleSymbol={data?.saleSymbol}
      paymentOptions={paymentOptions}
      selectedPayment={selectedIndex}
      onSelectPayment={(index) => setSelectedToken(paymentOptions[index]?.address)}
      price={data?.price}
      market={market}
      discount={discount}
      available={data?.tokensRemaining}
      balanceLabel={
        account && balance !== undefined && payment
          ? `${balance.toLocaleString(undefined, { maximumFractionDigits: 4 })} ${payment.symbol}`
          : undefined
      }
      onMax={account && balance !== undefined ? handleMax : undefined}
      savings={savingsNumber ? `$${savingsNumber.toFixed(2)}` : undefined}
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
  const live = isFixedPriceSaleConfigured()
  return (
    <Page>
      <AppBody>
        <AppHeader
          headingAs="h1"
          title={t('Buy at a fixed price')}
          subtitle={t('Tokens sold by the foundation at a fixed price: no slippage, no pressure on the pools')}
          noConfig
        />
        {!live && (
          <Box p="16px" pb="0">
            <Message variant="warning">
              <Text>{t('The fixed price sale is not live yet. Come back soon!')}</Text>
            </Message>
          </Box>
        )}
        {live ? <LiveSale /> : <PreviewSale />}
      </AppBody>
    </Page>
  )
}

export default FoundationBuy
