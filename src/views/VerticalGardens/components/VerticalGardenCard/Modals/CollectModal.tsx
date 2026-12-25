import React, { useState } from 'react'
import {
  Modal,
  Text,
  Button,
  Heading,
  Flex,
  AutoRenewIcon,
  ButtonMenu,
  ButtonMenuItem,
  HelpIcon,
  useTooltip,
} from '@plantswap/uikit'
import { originOf, useEffects3D } from 'components/Effects3D'
import { useTranslation } from 'contexts/Localization'
import useTheme from 'hooks/useTheme'
import useToast from 'hooks/useToast'
import { Token } from 'config/constants/types'
import { formatNumber } from 'utils/formatBalance'
import { getTxErrorToast, isWalletRpcError } from 'utils/txError'
import { setupNetwork } from 'utils/wallet'
import useHarvestVerticalGarden from '../../../hooks/useHarvestVerticalGarden'
import useStakeVerticalGarden from '../../../hooks/useStakeVerticalGarden'

interface CollectModalProps {
  formattedBalance: string
  fullBalance: string
  stakingRewardToken: Token
  earningsDollarValue: number
  vgId: number
  isBnbPool: boolean
  isCompoundPool?: boolean
  onDismiss?: () => void
}

const CollectModal: React.FC<CollectModalProps> = ({
  formattedBalance,
  fullBalance,
  stakingRewardToken,
  earningsDollarValue,
  vgId,
  isCompoundPool = false,
  onDismiss,
}) => {
  const { t } = useTranslation()
  const { theme } = useTheme()
  const { toastSuccess, toastError } = useToast()
  const { play } = useEffects3D()
  const { onReward } = useHarvestVerticalGarden(vgId)
  const { onStake } = useStakeVerticalGarden(vgId)
  const [pendingTx, setPendingTx] = useState(false)
  const [shouldCompound, setShouldCompound] = useState(isCompoundPool)
  const { targetRef, tooltip, tooltipVisible } = useTooltip(
    <>
      <Text mb="12px">{t('Compound: collect and restake PLANT into pool.')}</Text>
      <Text>{t('Harvest: collect PLANT and send to wallet')}</Text>
    </>,
    { placement: 'bottom-end', tooltipOffset: [20, 10] },
  )

  const handleTxError = async (e: unknown) => {
    console.error(e)
    if (isWalletRpcError(e)) {
      // Push known-good BSC RPC URLs into the wallet when possible (helps new /
      // misconfigured networks; MetaMask may ignore updates to an existing chain).
      await setupNetwork()
    }
    const { title, description } = getTxErrorToast(e)
    toastError(t(title), t(description))
  }

  const handleHarvestConfirm = async (event: React.MouseEvent<HTMLButtonElement>) => {
    const button = event.currentTarget
    setPendingTx(true)
    // compounding
    if (shouldCompound) {
      try {
        await onStake(fullBalance)
        toastSuccess(
          `${t('Compounded')}!`,
          t('Your %symbol% earnings have been re-invested into the pool!', { symbol: stakingRewardToken.symbol }),
        )
        setPendingTx(false)
        onDismiss()
      } catch (e) {
        await handleTxError(e)
        setPendingTx(false)
      }
    } else {
      // harvesting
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
        await handleTxError(e)
        setPendingTx(false)
      }
    }
  }

  return (
    <Modal
      title={`${stakingRewardToken.symbol} ${isCompoundPool ? t('Collect') : t('Harvest')}`}
      onDismiss={onDismiss}
      headerBackground={theme.colors.gradients.cardHeader}
    >
      {isCompoundPool && (
        <Flex justifyContent="center" alignItems="center" mb="24px">
          <ButtonMenu
            activeIndex={shouldCompound ? 0 : 1}
            scale="sm"
            variant="subtle"
            onItemClick={(index) => setShouldCompound(!index)}
          >
            <ButtonMenuItem as="button">{t('Compound')}</ButtonMenuItem>
            <ButtonMenuItem as="button">{t('Harvest')}</ButtonMenuItem>
          </ButtonMenu>
          <Flex ml="10px" ref={targetRef}>
            <HelpIcon color="textSubtle" />
          </Flex>
          {tooltipVisible && tooltip}
        </Flex>
      )}

      <Flex justifyContent="space-between" alignItems="center" mb="24px">
        <Text>{shouldCompound ? t('Compounding') : t('Harvesting')}:</Text>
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
