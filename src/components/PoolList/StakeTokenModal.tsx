import React, { useState } from 'react'
import styled from 'styled-components'
import BigNumber from 'bignumber.js'
import { AutoRenewIcon, BalanceInput, Button, Flex, Image, Link, Modal, Slider, Text } from '@plantswap/uikit'
import { Token } from 'config/constants/types'
import { useTranslation } from 'contexts/Localization'
import useToast from 'hooks/useToast'
import { getAddress } from 'utils/addressHelpers'
import { formatNumber, getDecimalAmount, getFullDisplayBalance } from 'utils/formatBalance'
import useWalletTransaction from './useWalletTransaction'

const StyledLink = styled(Link)`
  width: 100%;
`

const PercentageButton = styled(Button)`
  flex-grow: 1;
`

interface StakeTokenModalProps {
  title: string
  headerBackground: string
  token: Token
  tokenPrice: number
  /** The most that can be moved: the wallet's balance, or the stake when it is being removed. */
  max: BigNumber
  isRemovingStake: boolean
  /** Shown above the amount. */
  notice?: string
  /** Why an amount cannot be confirmed, if there is a reason besides the balance. */
  getAmountError?: (amount: BigNumber) => string | undefined
  successMessage: string
  onConfirm: (amount: string, decimals: number) => Promise<unknown>
  onDismiss?: () => void
}

/** Moves an amount of one token into or out of a pool. The pool's own hooks send the transaction. */
const StakeTokenModal: React.FC<StakeTokenModalProps> = ({
  title,
  headerBackground,
  token,
  tokenPrice,
  max,
  isRemovingStake,
  notice,
  getAmountError,
  successMessage,
  onConfirm,
  onDismiss,
}) => {
  const { t } = useTranslation()
  const { toastSuccess } = useToast()
  const { send, isPending } = useWalletTransaction()
  const [amount, setAmount] = useState('')
  const [percent, setPercent] = useState(0)

  const rawAmount = getDecimalAmount(amount, token.decimals)
  const amountError = getAmountError?.(rawAmount)
  const isOverMax = rawAmount.gt(max)

  const handleAmountChange = (input: string) => {
    const share = getDecimalAmount(input, token.decimals).div(max).times(100)
    setPercent(share.isFinite() ? Math.min(Math.floor(share.toNumber()), 100) : 0)
    setAmount(input)
  }

  const handlePercentChange = (newPercent: number) => {
    setAmount(
      newPercent > 0 ? getFullDisplayBalance(max.div(100).times(newPercent), token.decimals, token.decimals) : '',
    )
    setPercent(newPercent)
  }

  const handleConfirm = async () => {
    if (!(await send(() => onConfirm(amount, token.decimals)))) return
    toastSuccess(`${isRemovingStake ? t('Unstaked') : t('Staked')}!`, successMessage)
    onDismiss()
  }

  return (
    <Modal title={title} onDismiss={onDismiss} headerBackground={headerBackground}>
      {notice && (
        <Text color="secondary" bold mb="24px" style={{ textAlign: 'center' }} fontSize="16px">
          {notice}
        </Text>
      )}
      <Flex alignItems="center" justifyContent="space-between" mb="8px">
        <Text bold>{isRemovingStake ? t('Unstake') : t('Stake')}:</Text>
        <Flex alignItems="center" minWidth="70px">
          <Image src={`/images/tokens/${getAddress(token.address)}.png`} width={24} height={24} alt={token.symbol} />
          <Text ml="4px" bold>
            {token.symbol}
          </Text>
        </Flex>
      </Flex>
      <BalanceInput
        value={amount}
        onUserInput={handleAmountChange}
        currencyValue={tokenPrice > 0 && `~${formatNumber(Number(amount) * tokenPrice)} USD`}
        isWarning={isOverMax || Boolean(amountError)}
        decimals={token.decimals}
      />
      {amountError && (
        <Text color="failure" fontSize="12px" style={{ textAlign: 'right' }} mt="4px">
          {amountError}
        </Text>
      )}
      <Text ml="auto" color="textSubtle" fontSize="12px" mb="8px">
        {t('Balance: %balance%', { balance: getFullDisplayBalance(max, token.decimals) })}
      </Text>
      <Slider
        min={0}
        max={100}
        value={percent}
        onValueChanged={handlePercentChange}
        name="stake"
        valueLabel={`${percent}%`}
        step={1}
      />
      <Flex alignItems="center" justifyContent="space-between" mt="8px">
        {[25, 50, 75, 100].map((value) => (
          <PercentageButton
            key={value}
            scale="xs"
            mx="2px"
            p="4px 16px"
            variant="tertiary"
            onClick={() => handlePercentChange(value)}
          >
            {value === 100 ? t('Max') : `${value}%`}
          </PercentageButton>
        ))}
      </Flex>
      <Button
        isLoading={isPending}
        endIcon={isPending ? <AutoRenewIcon spin color="currentColor" /> : null}
        onClick={handleConfirm}
        disabled={!rawAmount.gt(0) || isOverMax || Boolean(amountError)}
        mt="24px"
      >
        {isPending ? t('Confirming') : t('Confirm')}
      </Button>
      {!isRemovingStake && (
        <StyledLink external href="/swap">
          <Button width="100%" mt="8px" variant="secondary">
            {t('Get %symbol%', { symbol: token.symbol })}
          </Button>
        </StyledLink>
      )}
    </Modal>
  )
}

export default StakeTokenModal
