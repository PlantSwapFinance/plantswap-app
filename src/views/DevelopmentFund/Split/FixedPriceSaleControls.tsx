import React, { useEffect, useState } from 'react'
import { parseUnits } from 'ethers'
import { Button, Card, CardBody, Flex, Heading, Input, LinkExternal, Message, Skeleton, Text } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import { DEFAULT_GAS_LIMIT } from 'config'
import { getFixedPriceSaleAddress } from 'utils/addressHelpers'
import { getBep20Contract, getFixedPriceSaleContract } from 'utils/contractHelpers'
import { callWithEstimateGas } from 'utils/calls/estimateGas'
import { getBscScanLink, isAddress } from 'utils'
import { ControlRow, formatDate, formatToken, InputAction, SectionTitle, shortAddress } from './AdminUi'
import useSaleAdminData from './useSaleAdminData'
import useSendTx from './useSendTx'

const sameAddress = (a?: string, b?: string) => Boolean(a && b && a.toLowerCase() === b.toLowerCase())

/** An error message when `value` is not a non-negative decimal amount. */
const validateAmount = (value: string) => {
  try {
    return parseUnits(value, 18) >= 0n ? null : 'Must be positive'
  } catch {
    return 'Not a number'
  }
}

const validateAddress = (value: string) => (isAddress(value) ? null : 'Not a valid address')

const toTimestamp = (value: string) => (value ? BigInt(Math.floor(new Date(value).getTime() / 1000)) : 0n)

const toDateInput = (timestamp: bigint) => {
  if (timestamp === 0n) return ''
  const date = new Date(Number(timestamp) * 1000)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

const limitText = (amount: bigint) => (amount === 0n ? 'No limit' : `${formatToken(amount)} PLANT`)

/** Every setting the owner of the fixed price sale can change, with the current value read from the contract. */
const FixedPriceSaleControls: React.FC = () => {
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()
  const [refreshKey, setRefreshKey] = useState(0)
  const { data, error } = useSaleAdminData(refreshKey)
  const { send, pending } = useSendTx()
  const [windowStart, setWindowStart] = useState('')
  const [windowEnd, setWindowEnd] = useState('')
  const [payees, setPayees] = useState<{ account: string; bps: string }[]>([])

  useEffect(() => {
    if (!data) return
    setWindowStart(toDateInput(data.startTime))
    setWindowEnd(toDateInput(data.endTime))
    setPayees(data.payees.map((payee) => ({ account: payee.account, bps: String(payee.bps) })))
  }, [data])

  if (error) {
    return (
      <Message variant="danger">
        <Text>{t('Could not read the fixed price sale contract.')}</Text>
      </Message>
    )
  }
  if (!data) return <Skeleton height="200px" />

  const isOwner = sameAddress(account, data.owner)
  const isPendingOwner = sameAddress(account, data.pendingOwner)
  const disabled = !isOwner || pending !== null

  /** Sends one owner call and rereads the contract once it is mined. */
  const call = (key: string, summary: string, method: string, args: unknown[]) =>
    send(key, summary, (signer) =>
      callWithEstimateGas(getFixedPriceSaleContract(signer), method, args, { fallbackGasLimit: DEFAULT_GAS_LIMIT }),
    ).then((ok) => {
      setRefreshKey((key2) => key2 + 1)
      return ok
    })

  const nextIncrease = data.lastPriceIncrease === 0n ? 0n : data.lastPriceIncrease + data.priceIncreaseCooldown
  const payeesTotal = payees.reduce((sum, payee) => sum + (Number(payee.bps) || 0), 0)
  const payeesValid =
    payees.length > 0 &&
    payeesTotal === 10000 &&
    payees.every((payee) => isAddress(payee.account) && Number(payee.bps) > 0)

  return (
    <Card mb="24px">
      <CardBody>
        <Flex justifyContent="space-between" alignItems="center" flexWrap="wrap" style={{ gap: '8px' }}>
          <Heading scale="md">{t('Fixed price sale')}</Heading>
          <LinkExternal href={getBscScanLink(getFixedPriceSaleAddress(), 'address')}>
            {shortAddress(getFixedPriceSaleAddress())}
          </LinkExternal>
        </Flex>
        <Text color="textSubtle" mb="8px">
          {t('Owner')}: {data.owner}
        </Text>
        {!isOwner && !isPendingOwner && (
          <Message variant="warning" mb="8px">
            <Text>{t('Connect with the owner wallet to change these settings.')}</Text>
          </Message>
        )}

        <SectionTitle>{t('Status')}</SectionTitle>
        <ControlRow
          label={t('Sale')}
          current={`${data.paused ? t('Paused') : t('Running')} · ${data.saleOpen ? t('Open to buyers') : t('Closed to buyers')}`}
          hint={t(
            'Paused stops every purchase. The sale is also closed outside its window or when nothing is left to sell.',
          )}
        >
          {data.paused ? (
            <Button
              scale="sm"
              disabled={disabled}
              isLoading={pending === 'unpause'}
              onClick={() => call('unpause', 'Resume the fixed price sale', 'unpause', [])}
            >
              {t('Unpause')}
            </Button>
          ) : (
            <Button
              scale="sm"
              variant="danger"
              disabled={disabled}
              isLoading={pending === 'pause'}
              onClick={() => call('pause', 'Pause the fixed price sale', 'pause', [])}
            >
              {t('Pause')}
            </Button>
          )}
        </ControlRow>
        <ControlRow
          label={t('Stock')}
          current={`${formatToken(data.tokensRemaining)} PLANT ${t('left')} · ${formatToken(data.totalSold)} PLANT ${t('sold')}`}
          hint={t('The sale sells the PLANT it holds. The Development Fund tab can send it PLANT.')}
        />

        <SectionTitle>{t('Price')}</SectionTitle>
        <ControlRow
          label={t('Price per PLANT (USD)')}
          current={`${formatToken(data.price)}$`}
          hint={`${
            data.maxPriceIncreaseBps === 0n
              ? t('No limit on increases.')
              : t('Each increase is at most %bps%%.', { bps: Number(data.maxPriceIncreaseBps) / 100 })
          } ${t('Next increase allowed')}: ${nextIncrease === 0n ? t('now') : formatDate(nextIncrease)}. ${t('Decreases are never delayed.')}`}
        >
          <InputAction
            placeholder="0.0084"
            buttonLabel={t('Set price')}
            disabled={disabled}
            isLoading={pending === 'price'}
            validate={validateAmount}
            onSubmit={(value) => call('price', `Set the sale price to ${value}$`, 'setPrice', [parseUnits(value, 18)])}
          />
        </ControlRow>
        <ControlRow
          label={t('Minimum price (USD)')}
          current={data.minPrice === 0n ? t('None') : `${formatToken(data.minPrice)}$`}
          hint={t('A floor under the price. It cannot be above the current price. 0 removes it.')}
        >
          <InputAction
            placeholder="0"
            buttonLabel={t('Set minimum')}
            disabled={disabled}
            isLoading={pending === 'minPrice'}
            validate={validateAmount}
            onSubmit={(value) =>
              call('minPrice', `Set the minimum sale price to ${value}$`, 'setMinPrice', [parseUnits(value, 18)])
            }
          />
        </ControlRow>

        <SectionTitle>{t('Limits')}</SectionTitle>
        <ControlRow
          label={t('Max per purchase')}
          current={limitText(data.maxPerPurchase)}
          hint={t('PLANT per buy. 0 = no limit.')}
        >
          <InputAction
            placeholder="0"
            buttonLabel={t('Set')}
            disabled={disabled}
            isLoading={pending === 'maxPerPurchase'}
            validate={validateAmount}
            onSubmit={(value) =>
              call('maxPerPurchase', `Set max per purchase to ${value} PLANT`, 'setMaxPerPurchase', [
                parseUnits(value, 18),
              ])
            }
          />
        </ControlRow>
        <ControlRow
          label={t('Max per wallet')}
          current={limitText(data.maxPerWallet)}
          hint={t('PLANT per address over the whole sale. 0 = no limit.')}
        >
          <InputAction
            placeholder="0"
            buttonLabel={t('Set')}
            disabled={disabled}
            isLoading={pending === 'maxPerWallet'}
            validate={validateAmount}
            onSubmit={(value) =>
              call('maxPerWallet', `Set max per wallet to ${value} PLANT`, 'setMaxPerWallet', [parseUnits(value, 18)])
            }
          />
        </ControlRow>
        <ControlRow
          label={t('Sale cap')}
          current={limitText(data.saleCap)}
          hint={t('PLANT sold over the life of the sale. 0 = no cap. A cap at or below what was sold ends the sale.')}
        >
          <InputAction
            placeholder="0"
            buttonLabel={t('Set')}
            disabled={disabled}
            isLoading={pending === 'saleCap'}
            validate={validateAmount}
            onSubmit={(value) =>
              call('saleCap', `Set the sale cap to ${value} PLANT`, 'setSaleCap', [parseUnits(value, 18)])
            }
          />
        </ControlRow>
        <ControlRow
          label={t('Sale window')}
          current={`${formatDate(data.startTime)} → ${data.endTime === 0n ? t('no end') : formatDate(data.endTime)}`}
          hint={t('Leave the start empty to open now and the end empty for no end.')}
        >
          <Input
            type="datetime-local"
            scale="sm"
            value={windowStart}
            onChange={(e) => setWindowStart(e.target.value)}
            style={{ maxWidth: '220px' }}
          />
          <Input
            type="datetime-local"
            scale="sm"
            value={windowEnd}
            onChange={(e) => setWindowEnd(e.target.value)}
            style={{ maxWidth: '220px' }}
          />
          <Button
            scale="sm"
            disabled={disabled || (Boolean(windowEnd) && toTimestamp(windowEnd) <= toTimestamp(windowStart))}
            isLoading={pending === 'window'}
            onClick={() =>
              call('window', 'Set the sale window', 'setSaleWindow', [toTimestamp(windowStart), toTimestamp(windowEnd)])
            }
          >
            {t('Save window')}
          </Button>
        </ControlRow>

        <SectionTitle>{t('Payment stablecoins')}</SectionTitle>
        {data.paymentTokens.map((token) => {
          const isDefault = sameAddress(token.address, data.defaultPaymentToken)
          return (
            <ControlRow
              key={token.address}
              label={`${token.symbol}${isDefault ? ` (${t('default')})` : ''}`}
              current={`${token.enabled ? t('Accepted') : t('Not accepted')} · ${shortAddress(token.address)}`}
            >
              <Button
                scale="sm"
                variant="secondary"
                disabled={disabled || (isDefault && token.enabled)}
                isLoading={pending === `enable-${token.address}`}
                onClick={() =>
                  call(
                    `enable-${token.address}`,
                    `${token.enabled ? 'Stop accepting' : 'Accept'} ${token.symbol}`,
                    'setPaymentTokenEnabled',
                    [token.address, !token.enabled],
                  )
                }
              >
                {token.enabled ? t('Disable') : t('Enable')}
              </Button>
              {!isDefault && (
                <Button
                  scale="sm"
                  variant="secondary"
                  disabled={disabled || !token.enabled}
                  isLoading={pending === `default-${token.address}`}
                  onClick={() =>
                    call(`default-${token.address}`, `Make ${token.symbol} the default`, 'setDefaultPaymentToken', [
                      token.address,
                    ])
                  }
                >
                  {t('Make default')}
                </Button>
              )}
            </ControlRow>
          )
        })}
        <ControlRow label={t('Add a stablecoin')} hint={t('Only a USD stablecoin worth 1$, without transfer fees.')}>
          <InputAction
            placeholder="0x…"
            buttonLabel={t('Add')}
            disabled={disabled}
            isLoading={pending === 'addToken'}
            validate={validateAddress}
            onSubmit={(value) =>
              call('addToken', `Accept ${shortAddress(value)} as payment`, 'addPaymentToken', [value])
            }
          />
        </ControlRow>

        <SectionTitle>{t('Payees')}</SectionTitle>
        <Text color="textSubtle" small>
          {t('Where each payment goes, in basis points (10000 = 100%). The first payee gets the rounding remainder.')}
        </Text>
        {payees.map((payee, i) => (
          <Flex key={i} style={{ gap: '8px' }} mt="8px">
            <Input
              scale="sm"
              value={payee.account}
              placeholder="0x…"
              isWarning={!isAddress(payee.account)}
              onChange={(e) =>
                setPayees(payees.map((p, j) => (j === i ? { ...p, account: e.target.value.trim() } : p)))
              }
            />
            <Input
              scale="sm"
              value={payee.bps}
              placeholder="bps"
              style={{ maxWidth: '100px' }}
              onChange={(e) => setPayees(payees.map((p, j) => (j === i ? { ...p, bps: e.target.value.trim() } : p)))}
            />
            <Button scale="sm" variant="text" onClick={() => setPayees(payees.filter((_, j) => j !== i))}>
              ✕
            </Button>
          </Flex>
        ))}
        <Flex mt="8px" style={{ gap: '8px' }} alignItems="center" flexWrap="wrap">
          <Button scale="sm" variant="secondary" onClick={() => setPayees([...payees, { account: '', bps: '' }])}>
            {t('Add payee')}
          </Button>
          <Text color={payeesTotal === 10000 ? 'textSubtle' : 'failure'}>
            {t('Total')}: {payeesTotal} / 10000
          </Text>
          <Button
            scale="sm"
            disabled={disabled || !payeesValid}
            isLoading={pending === 'payees'}
            onClick={() =>
              call('payees', 'Update the sale payees', 'setPayees', [
                payees.map((payee) => ({ account: payee.account, bps: Number(payee.bps) })),
              ])
            }
          >
            {t('Save payees')}
          </Button>
        </Flex>

        <SectionTitle>{t('Withdraw')}</SectionTitle>
        <ControlRow
          label={t('Withdraw unsold PLANT')}
          current={`${formatToken(data.tokensRemaining)} PLANT ${t('in the contract')}`}
          hint={t('Sent to the connected owner wallet.')}
        >
          <InputAction
            placeholder={t('Amount')}
            buttonLabel={t('Withdraw')}
            disabled={disabled}
            isLoading={pending === 'withdraw'}
            validate={validateAmount}
            onSubmit={(value) =>
              call('withdraw', `Withdraw ${value} unsold PLANT`, 'withdrawUnsold', [account, parseUnits(value, 18)])
            }
          />
        </ControlRow>
        <ControlRow
          label={t('Rescue a token sent by mistake')}
          hint={t('Any token but PLANT, sent to the connected owner wallet. Enter "token address, amount".')}
        >
          <InputAction
            placeholder="0x…, 12.5"
            buttonLabel={t('Rescue')}
            disabled={disabled}
            isLoading={pending === 'rescue'}
            validate={(value) => {
              const [address, amount] = value.split(',').map((part) => part.trim())
              return validateAddress(address ?? '') ?? (amount ? validateAmount(amount) : 'Add the amount')
            }}
            onSubmit={async (value) => {
              const [address, amount] = value.split(',').map((part) => part.trim())
              const decimals = Number(await getBep20Contract(address).decimals())
              return call('rescue', `Rescue ${amount} of ${shortAddress(address)}`, 'rescueTokens', [
                address,
                account,
                parseUnits(amount, decimals),
              ])
            }}
          />
        </ControlRow>

        <SectionTitle>{t('Ownership')}</SectionTitle>
        <ControlRow
          label={t('Transfer ownership')}
          current={
            data.pendingOwner !== '0x0000000000000000000000000000000000000000'
              ? `${t('Waiting for')} ${data.pendingOwner} ${t('to accept')}`
              : undefined
          }
          hint={t('Two steps: the new owner must accept from their wallet. Until then this wallet stays the owner.')}
        >
          {isPendingOwner ? (
            <Button
              scale="sm"
              disabled={pending !== null}
              isLoading={pending === 'accept'}
              onClick={() => call('accept', 'Accept the sale ownership', 'acceptOwnership', [])}
            >
              {t('Accept ownership')}
            </Button>
          ) : (
            <InputAction
              placeholder="0x…"
              buttonLabel={t('Propose')}
              disabled={disabled}
              isLoading={pending === 'transfer'}
              validate={validateAddress}
              onSubmit={(value) =>
                call('transfer', `Propose ${shortAddress(value)} as the sale owner`, 'transferOwnership', [value])
              }
            />
          )}
        </ControlRow>
      </CardBody>
    </Card>
  )
}

export default FixedPriceSaleControls
