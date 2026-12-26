import React, { useState } from 'react'
import {
  AutoRenewIcon,
  Button,
  ButtonMenu,
  ButtonMenuItem,
  Flex,
  Heading,
  HelpIcon,
  Modal,
  Text,
  useTooltip,
} from '@plantswap/uikit'
import { Token } from 'config/constants/types'
import { originOf, useEffects3D } from 'components/Effects3D'
import { useTranslation } from 'contexts/Localization'
import useTheme from 'hooks/useTheme'
import useToast from 'hooks/useToast'
import { formatNumber } from 'utils/formatBalance'
import useWalletTransaction from './useWalletTransaction'

interface HarvestModalProps {
  token: Token
  formattedBalance: string
  fullBalance: string
  earningsDollarValue: number
  onHarvest: () => Promise<unknown>
  /** Stakes the earnings again. Offered as the first choice where it is given. */
  onCompound?: () => Promise<unknown>
  onDismiss?: () => void
}

const HarvestModal: React.FC<HarvestModalProps> = ({
  token,
  formattedBalance,
  fullBalance,
  earningsDollarValue,
  onHarvest,
  onCompound,
  onDismiss,
}) => {
  const { t } = useTranslation()
  const { theme } = useTheme()
  const { toastSuccess } = useToast()
  const { play } = useEffects3D()
  const { send, isPending } = useWalletTransaction()
  const canCompound = Boolean(onCompound)
  const [shouldCompound, setShouldCompound] = useState(canCompound)
  const { targetRef, tooltip, tooltipVisible } = useTooltip(
    <>
      <Text mb="12px">{t('Compound: collect and restake PLANT into pool.')}</Text>
      <Text>{t('Harvest: collect PLANT and send to wallet')}</Text>
    </>,
    { placement: 'bottom-end', tooltipOffset: [20, 10] },
  )

  const handleConfirm = async (event: React.MouseEvent<HTMLButtonElement>) => {
    const button = event.currentTarget
    if (!(await send(shouldCompound ? onCompound : onHarvest))) return

    if (shouldCompound) {
      toastSuccess(
        `${t('Compounded')}!`,
        t('Your %symbol% earnings have been re-invested into the pool!', { symbol: token.symbol }),
      )
    } else {
      toastSuccess(
        `${t('Harvested')}!`,
        t('Your %symbol% earnings have been sent to your wallet!', { symbol: token.symbol }),
      )
      play('harvest', { origin: originOf(button), amount: Number(fullBalance), token })
    }
    onDismiss()
  }

  return (
    <Modal
      title={`${token.symbol} ${canCompound ? t('Collect') : t('Harvest')}`}
      onDismiss={onDismiss}
      headerBackground={theme.colors.gradients.cardHeader}
    >
      {canCompound && (
        <Flex justifyContent="center" alignItems="center" mb="24px">
          <ButtonMenu
            activeIndex={shouldCompound ? 0 : 1}
            scale="sm"
            variant="subtle"
            onItemClick={(index) => setShouldCompound(index === 0)}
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
            {formattedBalance} {token.symbol}
          </Heading>
          {earningsDollarValue > 0 && (
            <Text fontSize="12px" color="textSubtle">{`~${formatNumber(earningsDollarValue)} USD`}</Text>
          )}
        </Flex>
      </Flex>

      <Button
        mt="8px"
        onClick={handleConfirm}
        isLoading={isPending}
        endIcon={isPending ? <AutoRenewIcon spin color="currentColor" /> : null}
      >
        {isPending ? t('Confirming') : t('Confirm')}
      </Button>
      <Button variant="text" onClick={onDismiss} pb="0px">
        {t('Close Window')}
      </Button>
    </Modal>
  )
}

export default HarvestModal
