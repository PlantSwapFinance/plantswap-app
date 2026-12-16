import React, { useEffect, useState } from 'react'
import { formatUnits, parseUnits } from 'ethers'
import { Button, Card, CardBody, Flex, Heading, Input, LinkExternal, Text } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import { DEFAULT_GAS_LIMIT } from 'config'
import { getFixedPriceSaleAddress } from 'utils/addressHelpers'
import { getBep20Contract, getFixedPriceSaleContract } from 'utils/contractHelpers'
import { callWithEstimateGas } from 'utils/calls/estimateGas'
import { getBscScanLink } from 'utils'
import { isFixedPriceSaleConfigured } from 'views/Foundation/Buy/useFixedPriceSale'
import { formatToken } from './AdminUi'

const formatUsd = (usd: bigint) =>
  `${Number(formatUnits(usd, 18)).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}$`
import useSendTx from './useSendTx'

interface FundSaleCardProps {
  /** The Development Fund's balance of the sale token (PLANT) */
  balance: bigint
  canSend: boolean
  onSent: () => void
}

/** Sends PLANT from the Development Fund to the fixed price sale, which sells the PLANT it holds. */
const FundSaleCard: React.FC<FundSaleCardProps> = ({ balance, canSend, onSent }) => {
  const { t } = useTranslation()
  const { send, pending } = useSendTx()
  const [amount, setAmount] = useState('')
  const [sale, setSale] = useState<{
    saleToken: string
    tokensRemaining: bigint
    /** USD (18 decimals) per PLANT */
    price: bigint
    minPrice: bigint
  } | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    if (!isFixedPriceSaleConfigured()) return undefined
    let cancelled = false
    const contract = getFixedPriceSaleContract()
    Promise.all([contract.saleToken(), contract.tokensRemaining(), contract.price(), contract.minPrice()])
      .then(
        ([saleToken, tokensRemaining, price, minPrice]) =>
          !cancelled && setSale({ saleToken, tokensRemaining, price, minPrice }),
      )
      .catch((e) => console.error('Failed to read the fixed price sale', e))
    return () => {
      cancelled = true
    }
  }, [refreshKey])

  if (!isFixedPriceSaleConfigured()) return null

  let raw: bigint | null = null
  let error: string | null = null
  if (amount) {
    try {
      raw = parseUnits(amount, 18)
      if (raw <= 0n) error = t('Enter an amount above 0')
      else if (raw > balance) error = t('More than the wallet holds')
    } catch {
      error = t('Not a number')
    }
  }

  /** What `raw` PLANT sells for at `price` (USD with 18 decimals per PLANT). */
  const usdFor = (price: bigint) => formatUsd(((raw ?? 0n) * price) / 10n ** 18n)

  const handleSend = async () => {
    if (!sale || raw === null) return
    const ok = await send('fundSale', `Send ${amount} PLANT to the fixed price sale`, (signer) =>
      callWithEstimateGas(getBep20Contract(sale.saleToken, signer), 'transfer', [getFixedPriceSaleAddress(), raw], {
        fallbackGasLimit: DEFAULT_GAS_LIMIT,
      }),
    )
    if (ok) {
      setAmount('')
      setRefreshKey((key) => key + 1)
      onSent()
    }
  }

  return (
    <Card mb="24px">
      <CardBody>
        <Flex justifyContent="space-between" alignItems="center" flexWrap="wrap" style={{ gap: '8px' }}>
          <Heading scale="md">{t('Supply the fixed price sale')}</Heading>
          <LinkExternal href={getBscScanLink(getFixedPriceSaleAddress(), 'address')}>{t('Sale contract')}</LinkExternal>
        </Flex>
        <Text color="textSubtle" mt="8px">
          {t('The sale sells the PLANT it holds. Send it PLANT from this wallet to put it up for sale.')}
        </Text>
        <Text mt="8px">
          {t('For sale now')}: {sale ? `${formatToken(sale.tokensRemaining)} PLANT` : '…'} · {t('This wallet holds')}:{' '}
          {formatToken(balance)} PLANT
        </Text>
        <Flex mt="12px" style={{ gap: '8px' }} alignItems="center" flexWrap="wrap">
          <Input
            value={amount}
            placeholder={t('PLANT amount')}
            isWarning={Boolean(error)}
            onChange={(e) => setAmount(e.target.value.trim())}
            style={{ maxWidth: '260px' }}
          />
          <Button scale="sm" variant="secondary" onClick={() => setAmount(formatUnits(balance, 18))}>
            {t('Max')}
          </Button>
          <Button
            scale="sm"
            disabled={!canSend || !sale || raw === null || Boolean(error) || pending !== null}
            isLoading={pending === 'fundSale'}
            onClick={handleSend}
          >
            {t('Send to the sale')}
          </Button>
        </Flex>
        {error && (
          <Text color="failure" small mt="4px">
            {error}
          </Text>
        )}
        {sale && raw !== null && !error && (
          <Flex flexDirection="column" mt="12px" style={{ gap: '4px' }}>
            <Text bold>
              {t('Expected proceeds')}:{' '}
              {sale.minPrice > 0n && sale.minPrice < sale.price
                ? `${usdFor(sale.minPrice)} – ${usdFor(sale.price)}`
                : usdFor(sale.price)}
            </Text>
            <Text color="textSubtle" small>
              {sale.minPrice > 0n && sale.minPrice < sale.price
                ? t(
                    'From the floor price (%min%$) to the current price (%price%$) per PLANT. More if the price is raised before it sells.',
                    { min: formatToken(sale.minPrice), price: formatToken(sale.price) },
                  )
                : t('At the current price of %price%$ per PLANT. More if the price is raised before it sells.', {
                    price: formatToken(sale.price),
                  })}
            </Text>
          </Flex>
        )}
      </CardBody>
    </Card>
  )
}

export default FundSaleCard
