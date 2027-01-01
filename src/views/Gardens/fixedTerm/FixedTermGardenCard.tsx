import React, { useState } from 'react'
import styled from 'styled-components'
import { formatUnits, TransactionResponse } from 'ethers'
import { AutoRenewIcon, Box, Button, Card, CardBody, Flex, Heading, Input, LinkExternal, Text } from '@plantswap/uikit'
import ConnectWalletButton from 'components/ConnectWalletButton'
import { useTranslation } from 'contexts/Localization'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import { useFixedTermGarden, usePlant } from 'hooks/useContract'
import useToast from 'hooks/useToast'
import { useTransactionAdder } from 'state/transactions/hooks'
import { getBscScanLink } from 'utils'
import { submitAndWait } from 'utils/calls'
import { formatNumber } from 'utils/formatBalance'
import formatDateTime from 'utils/formatDateTime'
import { getTxErrorToast } from 'utils/txError'
import { isUnlocked, parsePlantAmount } from './helpers'
import { FixedTermGardenData } from './useFixedTermGardens'

const DAY_IN_SECONDS = 86400

const StyledCard = styled(Card)`
  box-shadow: 0px 1px 4px rgba(25, 19, 38, 0.15);
`

const Section = styled(Box)`
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid ${({ theme }) => theme.colors.cardBorder};
`

const formatPlant = (amount: bigint) => formatNumber(Number(formatUnits(amount, 18)), 0, 4)

const Row: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <Flex justifyContent="space-between" mb="4px">
    <Text color="textSubtle">{label}</Text>
    <Text bold>{children}</Text>
  </Flex>
)

interface FixedTermGardenCardProps {
  garden: FixedTermGardenData
  /** In %, null while unknown */
  apr: number | null
  plantBalance?: bigint
  onChange: () => void
}

type Action = 'approve' | 'stake' | 'harvest' | `withdraw-${number}`

const FixedTermGardenCard: React.FC<FixedTermGardenCardProps> = ({ garden, apr, plantBalance = 0n, onChange }) => {
  const { t, currentLanguage } = useTranslation()
  const { account } = useActiveWeb3React()
  const { toastSuccess, toastError } = useToast()
  const addTransaction = useTransactionAdder()
  const gardenContract = useFixedTermGarden(garden.address)
  const plantContract = usePlant()
  const [value, setValue] = useState('')
  const [pending, setPending] = useState<Action | null>(null)

  const { config, address, released, depositsOpen, user } = garden
  const now = Date.now() / 1000
  const amount = parsePlantAmount(value)
  const isTooMuch = amount !== null && amount > plantBalance
  const isApproved = Boolean(user && amount !== null && user.allowance >= amount)
  const unlockDate = formatDateTime(now + config.days * DAY_IN_SECONDS, currentLanguage.locale)

  const send = async (action: Action, summary: string, call: () => Promise<TransactionResponse>, success: string) => {
    setPending(action)
    try {
      const approval =
        action === 'approve' ? { tokenAddress: String(plantContract.target), spender: address } : undefined
      await submitAndWait(call(), (tx) => addTransaction(tx, { summary, approval }))
      toastSuccess(t('Success'), success)
      if (action === 'stake') setValue('')
    } catch (error) {
      console.error(error)
      const { title, description } = getTxErrorToast(error)
      toastError(t(title), t(description))
    } finally {
      setPending(null)
      onChange()
    }
  }

  const spinner = (action: Action) => (pending === action ? <AutoRenewIcon spin color="currentColor" /> : undefined)

  const handleApprove = () =>
    send('approve', 'Approve PLANT', () => plantContract.approve(address, amount), t('You can now stake your PLANT.'))

  const handleStake = () =>
    send(
      'stake',
      'Stake PLANT in a fixed term garden',
      () => gardenContract.deposit(amount),
      t('Your PLANT is locked until %date%.', { date: unlockDate }),
    )

  const handleHarvest = () =>
    send(
      'harvest',
      'Harvest a fixed term garden',
      () => gardenContract.claim(),
      t('Your %symbol% earnings have been sent to your wallet!', { symbol: 'PLANT' }),
    )

  const handleWithdraw = (id: number) =>
    send(
      `withdraw-${id}`,
      'Withdraw PLANT from a fixed term garden',
      () => gardenContract.withdraw(id),
      t('Your PLANT and its rewards have been sent to your wallet.'),
    )

  const renderStakeForm = () => (
    <Section>
      <Flex justifyContent="space-between" alignItems="center" mb="4px">
        <Text color="textSubtle" fontSize="14px">
          {t('Balance: %amount%', { amount: `${formatPlant(plantBalance)} PLANT` })}
        </Text>
        <Button
          scale="xs"
          variant="secondary"
          onClick={() => setValue(formatUnits(plantBalance, 18))}
          disabled={pending !== null || plantBalance === 0n}
        >
          {t('Max')}
        </Button>
      </Flex>
      <Input
        type="text"
        inputMode="decimal"
        placeholder="0.0"
        aria-label={t('Amount of PLANT to lock for %term%', { term: t(config.label) })}
        value={value}
        onChange={(event: React.ChangeEvent<HTMLInputElement>) => setValue(event.target.value.replace(',', '.'))}
        disabled={pending !== null}
      />
      {isTooMuch && (
        <Text color="failure" fontSize="14px" mt="4px">
          {t('Insufficient %symbol% balance.', { symbol: 'PLANT' })}
        </Text>
      )}
      <Text fontSize="14px" my="8px">
        {t('Locked until %date%. You cannot withdraw before.', { date: unlockDate })}
      </Text>
      {isApproved || amount === null ? (
        <Button
          width="100%"
          onClick={handleStake}
          disabled={amount === null || isTooMuch || pending !== null}
          endIcon={spinner('stake')}
        >
          {t('Lock PLANT')}
        </Button>
      ) : (
        <Button
          width="100%"
          onClick={handleApprove}
          disabled={isTooMuch || pending !== null}
          endIcon={spinner('approve')}
        >
          {t('Enable')}
        </Button>
      )}
    </Section>
  )

  return (
    <StyledCard>
      <CardBody>
        <Heading as="h3" scale="lg" mb="16px">
          {t(config.label)}
        </Heading>
        <Row label={t('APR')}>{apr === null ? '-' : `${formatNumber(apr)}%`}</Row>
        <Row label={t('Total staked')}>{`${formatPlant(garden.totalStaked)} PLANT`}</Row>

        {user && (user.positions.length > 0 || user.pendingReward > 0n) && (
          <Section>
            <Flex justifyContent="space-between" alignItems="center">
              <Box>
                <Text color="textSubtle" fontSize="14px">
                  {t('PLANT earned')}
                </Text>
                <Text bold>{formatPlant(user.pendingReward)}</Text>
              </Box>
              <Button
                scale="sm"
                onClick={handleHarvest}
                disabled={user.pendingReward === 0n || pending !== null}
                endIcon={spinner('harvest')}
              >
                {t('Harvest')}
              </Button>
            </Flex>
            {user.positions.map((position) => (
              <Flex key={position.id} justifyContent="space-between" alignItems="center" mt="12px">
                <Box>
                  <Text bold>{`${formatPlant(position.amount)} PLANT`}</Text>
                  <Text color="textSubtle" fontSize="12px">
                    {isUnlocked(position, released, now)
                      ? t('Unlocked')
                      : t('Unlocks on %date%', { date: formatDateTime(position.unlockTime, currentLanguage.locale) })}
                  </Text>
                </Box>
                <Button
                  scale="sm"
                  variant="secondary"
                  onClick={() => handleWithdraw(position.id)}
                  disabled={!isUnlocked(position, released, now) || pending !== null}
                  endIcon={spinner(`withdraw-${position.id}`)}
                >
                  {t('Withdraw')}
                </Button>
              </Flex>
            ))}
          </Section>
        )}

        {!depositsOpen && (
          <Section>
            <Text>{t('This garden does not accept new deposits.')}</Text>
          </Section>
        )}
        {depositsOpen && account && renderStakeForm()}
        {!account && (
          <Section>
            <ConnectWalletButton width="100%" />
          </Section>
        )}
        <Flex justifyContent="center" mt="16px">
          <LinkExternal href={getBscScanLink(address, 'address')}>{t('View Contract')}</LinkExternal>
        </Flex>
      </CardBody>
    </StyledCard>
  )
}

export default FixedTermGardenCard
