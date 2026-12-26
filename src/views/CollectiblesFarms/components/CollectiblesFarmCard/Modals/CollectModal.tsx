import React, { useState } from 'react'
import { Modal, Text, Button, Heading, Flex, AutoRenewIcon } from '@plantswap/uikit'
import { originOf, useEffects3D } from 'components/Effects3D'
import { useTranslation } from 'contexts/Localization'
import useTheme from 'hooks/useTheme'
import useToast from 'hooks/useToast'
import { Token } from 'config/constants/types'
import { formatNumber } from 'utils/formatBalance'
import useHarvestCollectiblesFarm from '../../../hooks/useHarvestCollectiblesFarm'

interface CollectModalProps {
  formattedBalance: string
  fullBalance: string
  stakingRewardToken: Token
  earningsDollarValue: number
  cfId: number
  isBnbPool: boolean
  onDismiss?: () => void
}

const CollectModal: React.FC<CollectModalProps> = ({
  formattedBalance,
  fullBalance,
  stakingRewardToken,
  earningsDollarValue,
  cfId,
  onDismiss,
}) => {
  const { t } = useTranslation()
  const { theme } = useTheme()
  const { toastSuccess, toastError } = useToast()
  const { play } = useEffects3D()
  const { onReward } = useHarvestCollectiblesFarm(cfId)
  const [pendingTx, setPendingTx] = useState(false)

  const handleHarvestConfirm = async (event: React.MouseEvent<HTMLButtonElement>) => {
    const button = event.currentTarget
    setPendingTx(true)
    try {
      await onReward()
      toastSuccess(
        `${t('Harvested')}!`,
        t('Your %symbol% earnings have been sent to your wallet!', { symbol: stakingRewardToken.symbol }),
      )
      play('harvest', { origin: originOf(button), amount: Number(fullBalance), token: stakingRewardToken })
      setPendingTx(false)
      onDismiss()
    } catch (e) {
      toastError(t('Error'), t('Please try again. Confirm the transaction and make sure you are paying enough gas!'))
      console.error(e)
      setPendingTx(false)
    }
  }

  return (
    <Modal
      title={`${stakingRewardToken.symbol} ${t('Harvest')}`}
      onDismiss={onDismiss}
      headerBackground={theme.colors.gradients.cardHeader}
    >
      <Flex justifyContent="space-between" alignItems="center" mb="24px">
        <Text>{t('Harvesting')}:</Text>
        <Flex flexDirection="column">
          <Heading>
            {formattedBalance} {stakingRewardToken.symbol}
          </Heading>
          {earningsDollarValue > 0 && (
            <Text fontSize="12px" color="textSubtle">{`~${formatNumber(earningsDollarValue)} USD`}</Text>
          )}
        </Flex>
      </Flex>

      <Button
        mt="8px"
        onClick={handleHarvestConfirm}
        isLoading={pendingTx}
        endIcon={pendingTx ? <AutoRenewIcon spin color="currentColor" /> : null}
      >
        {pendingTx ? t('Confirming') : t('Confirm')}
      </Button>
      <Button variant="text" onClick={onDismiss} pb="0px">
        {t('Close Window')}
      </Button>
    </Modal>
  )
}

export default CollectModal
