import React, { useEffect, useMemo, useState } from 'react'
import BigNumber from 'bignumber.js'
import { parseUnits, formatUnits } from 'ethers'
import { Box, Text, Input, Flex, Message } from '@plantswap/uikit'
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
import useFixedPriceSaleData, { isFixedPriceSaleConfigured, useQuote } from './useFixedPriceSale'

const SALE_TOKEN_DECIMALS = 18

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
  paymentSymbol?: string
  price?: number
  market?: number
  discount?: number
  available?: number
  saleOpen?: boolean
  amount: string
  onAmountChange: (value: string) => void
  costLabel: string
  error?: string
  connected: boolean
  /** Whole form is greyed out and the buttons cannot be pressed */
  disabled?: boolean
  canBuy: boolean
  isApproved?: boolean
  isApproving?: boolean
  isConfirming?: boolean
  onApprove?: () => void
  onConfirm?: () => void
}

// Purely presentational: the same layout is used for the live sale and for the "not live yet" preview.
const SaleForm: React.FC<SaleFormProps> = ({
  loading,
  saleSymbol = 'PLANT',
  paymentSymbol = 'BUSD',
  price,
  market,
  discount,
  available,
  saleOpen = true,
  amount,
  onAmountChange,
  costLabel,
  error,
  connected,
  disabled,
  canBuy,
  isApproved = false,
  isApproving = false,
  isConfirming = false,
  onApprove,
  onConfirm,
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
              <Text bold>{price !== undefined ? `${price} ${paymentSymbol} / ${saleSymbol}` : dash}</Text>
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
            <Flex justifyContent="space-between" mb="16px">
              <Text color="textSubtle">{t('Available')}</Text>
              <Text>{available !== undefined ? `${available.toLocaleString()} ${saleSymbol}` : dash}</Text>
            </Flex>
            {!saleOpen && (
              <Message variant="warning" mb="16px">
                <Text>{t('The sale is currently closed.')}</Text>
              </Message>
            )}
            <Text color="textSubtle" mb="4px">
              {t('Amount of %symbol% to buy', { symbol: saleSymbol })}
            </Text>
            <Input
              type="number"
              min="0"
              inputMode="decimal"
              placeholder="0.0"
              value={amount}
              onChange={(e) => onAmountChange(e.target.value)}
              disabled={disabled || isApproving || isConfirming}
            />
            <Flex justifyContent="space-between" mt="8px" mb="16px">
              <Text color="textSubtle">{t('You pay')}</Text>
              <Text bold>{costLabel}</Text>
            </Flex>
            {error && (
              <Text color="failure" mb="8px">
                {error}
              </Text>
            )}
            {connected ? (
              <ApproveConfirmButtons
                isApproveDisabled={disabled || !canBuy || isApproved || isApproving || isConfirming}
                isApproving={isApproving}
                isConfirmDisabled={disabled || !canBuy || !isApproved || isConfirming}
                isConfirming={isConfirming}
                onApprove={onApprove ?? (() => undefined)}
                onConfirm={onConfirm ?? (() => undefined)}
                confirmLabel={t('Buy')}
              />
            ) : (
              <ConnectWalletButton width="100%" />
            )}
          </>
        )}
    </Box>
  )
}

const LiveSale: React.FC = () => {
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()
  const { toastSuccess } = useToast()
  const sale = useFixedPriceSale()
  const data = useFixedPriceSaleData()
  const quote = useQuote()
  const marketPrice = usePlantBusdPrice()
  const paymentContract = useERC20(data?.paymentToken ?? '')

  const [amount, setAmount] = useState('')
  const [cost, setCost] = useState<bigint | null>(null)
  const tokenAmount = parseAmount(amount)

  // Exact cost comes from the contract so the UI always matches what will be charged.
  useEffect(() => {
    let cancelled = false
    if (!tokenAmount || !data) {
      setCost(null)
      return undefined
    }
    quote(tokenAmount)
      .then((c) => !cancelled && setCost(c))
      .catch(() => !cancelled && setCost(null))
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [amount, data?.rawPrice])

  const market = marketPrice ? Number(marketPrice.toSignificant(8)) : undefined
  // The payment token is expected to be a USD stablecoin, so it is compared 1:1 with the USD market price.
  const discount = market && data && market > 0 ? ((market - data.price) / market) * 100 : undefined

  const exceedsStock = Boolean(data && tokenAmount && Number(amount) > data.tokensRemaining)
  const exceedsLimit = Boolean(data && data.maxPerPurchase > 0 && tokenAmount && Number(amount) > data.maxPerPurchase)
  const canBuy = Boolean(data?.saleOpen && tokenAmount && cost && !exceedsStock && !exceedsLimit)

  const { isApproving, isApproved, isConfirming, handleApprove, handleConfirm } = useApproveConfirmTransaction({
    onRequiresApproval: async () =>
      hasSufficientAllowance(paymentContract, account, String(sale.target), new BigNumber((cost ?? 0n).toString())),
    onApprove: () => paymentContract.approve(String(sale.target), cost ?? 0n),
    onConfirm: () => sale.buy(tokenAmount),
    onSuccess: () => {
      toastSuccess(
        t('Purchase complete'),
        t('%amount% %symbol% sent to your wallet', { amount, symbol: data?.saleSymbol }),
      )
      setAmount('')
    },
  })

  const costLabel = useMemo(
    () =>
      cost !== null && data
        ? `${Number(formatUnits(cost, data.paymentDecimals)).toLocaleString(undefined, {
            maximumFractionDigits: 6,
          })} ${data.paymentSymbol}`
        : '-',
    [cost, data],
  )

  let error: string | undefined
  if (exceedsStock) error = t('Not enough tokens left in the sale.')
  else if (exceedsLimit)
    error = t('Maximum %max% %symbol% per purchase.', { max: data?.maxPerPurchase, symbol: data?.saleSymbol })

  return (
    <SaleForm
      loading={!data}
      saleSymbol={data?.saleSymbol}
      paymentSymbol={data?.paymentSymbol}
      price={data?.price}
      market={market}
      discount={discount}
      available={data?.tokensRemaining}
      saleOpen={data?.saleOpen}
      amount={amount}
      onAmountChange={setAmount}
      costLabel={costLabel}
      error={error}
      connected={Boolean(account)}
      canBuy={canBuy}
      isApproved={isApproved}
      isApproving={isApproving}
      isConfirming={isConfirming}
      onApprove={handleApprove}
      onConfirm={handleConfirm}
    />
  )
}

// Shown while no sale contract is configured: same layout, nothing can be pressed.
const PreviewSale: React.FC = () => {
  const { account } = useActiveWeb3React()
  return (
    <SaleForm amount="" onAmountChange={() => undefined} costLabel="-" connected={Boolean(account)} canBuy={false} disabled />
  )
}

const FoundationBuy: React.FC = () => {
  const { t } = useTranslation()
  const live = isFixedPriceSaleConfigured()
  return (
    <Page>
      <AppBody>
        <AppHeader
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
