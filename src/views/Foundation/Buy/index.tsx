import React, { useEffect, useMemo, useState } from 'react'
import BigNumber from 'bignumber.js'
import { parseUnits, formatUnits } from 'ethers'
import { Card, CardBody, Heading, Text, Input, Flex, Message } from '@plantswap/uikit'
import Page from 'components/Layout/Page'
import PageHeader from 'components/PageHeader'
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

const FoundationBuy: React.FC = () => {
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
      toastSuccess(t('Purchase complete'), t('%amount% %symbol% sent to your wallet', { amount, symbol: data?.saleSymbol }))
      setAmount('')
    },
  })

  const costLabel = useMemo(
    () => (cost !== null && data ? `${Number(formatUnits(cost, data.paymentDecimals)).toLocaleString(undefined, { maximumFractionDigits: 6 })} ${data.paymentSymbol}` : '-'),
    [cost, data],
  )

  return (
    <Page>
      <PageHeader>
        <Heading as="h1" scale="xxl" color="secondary" mb="24px">
          {t('Buy at the foundation fixed price')}
        </Heading>
        <Text>
          {t(
            'The foundation sells the tokens it collects at a fixed price, often below market. Buying here means no slippage for you, and no sell pressure on the liquidity pools for the project.',
          )}
        </Text>
      </PageHeader>
      <Card>
        <CardBody>
          {!isFixedPriceSaleConfigured() ? (
            <Message variant="warning">
              <Text>{t('The fixed price sale is not live on this network yet.')}</Text>
            </Message>
          ) : !data ? (
            <Text>{t('Loading...')}</Text>
          ) : (
            <>
              <Flex justifyContent="space-between" mb="8px">
                <Text color="textSubtle">{t('Fixed price')}</Text>
                <Text bold>{`${data.price} ${data.paymentSymbol} / ${data.saleSymbol}`}</Text>
              </Flex>
              <Flex justifyContent="space-between" mb="8px">
                <Text color="textSubtle">{t('Market price')}</Text>
                <Text>{market ? `$${market.toFixed(6)}` : '-'}</Text>
              </Flex>
              {discount !== undefined && discount > 0 && (
                <Flex justifyContent="space-between" mb="8px">
                  <Text color="textSubtle">{t('Your discount')}</Text>
                  <Text bold color="success">{`${discount.toFixed(2)}%`}</Text>
                </Flex>
              )}
              <Flex justifyContent="space-between" mb="16px">
                <Text color="textSubtle">{t('Available')}</Text>
                <Text>{`${data.tokensRemaining.toLocaleString()} ${data.saleSymbol}`}</Text>
              </Flex>
              {!data.saleOpen && (
                <Message variant="warning" mb="16px">
                  <Text>{t('The sale is currently closed.')}</Text>
                </Message>
              )}
              <Text color="textSubtle" mb="4px">
                {t('Amount of %symbol% to buy', { symbol: data.saleSymbol })}
              </Text>
              <Input
                type="number"
                min="0"
                inputMode="decimal"
                placeholder="0.0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                disabled={isApproving || isConfirming}
              />
              <Flex justifyContent="space-between" mt="8px" mb="16px">
                <Text color="textSubtle">{t('You pay')}</Text>
                <Text bold>{costLabel}</Text>
              </Flex>
              {exceedsStock && <Text color="failure" mb="8px">{t('Not enough tokens left in the sale.')}</Text>}
              {exceedsLimit && (
                <Text color="failure" mb="8px">
                  {t('Maximum %max% %symbol% per purchase.', { max: data.maxPerPurchase, symbol: data.saleSymbol })}
                </Text>
              )}
              {account ? (
                <ApproveConfirmButtons
                  isApproveDisabled={!canBuy || isApproved || isApproving || isConfirming}
                  isApproving={isApproving}
                  isConfirmDisabled={!canBuy || !isApproved || isConfirming}
                  isConfirming={isConfirming}
                  onApprove={handleApprove}
                  onConfirm={handleConfirm}
                  confirmLabel={t('Buy')}
                />
              ) : (
                <ConnectWalletButton width="100%" />
              )}
            </>
          )}
        </CardBody>
      </Card>
    </Page>
  )
}

export default FoundationBuy
