import type BigNumber from 'bignumber.js'
import React from 'react'
import { Modal } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import StakeAmountForm from './StakeAmountForm'
import useStakeAmount from './useStakeAmount'

export interface PoolWithdrawModalProps {
  max: BigNumber
  onConfirm: (amount: string) => Promise<void> | void
  onDismiss?: () => void
  tokenName?: string
  /**
   * When true the modal title reads "Unstake LP tokens"; otherwise "Unstake tokens".
   * LP pools unstake an LP token; single-token pools unstake the token directly.
   */
  useLp?: boolean
}

const PoolWithdrawModal: React.FC<PoolWithdrawModalProps> = ({
  onConfirm,
  onDismiss,
  max,
  tokenName = '',
  useLp = true,
}) => {
  const { t } = useTranslation()
  const form = useStakeAmount({
    max,
    onConfirm,
    onDismiss,
    success: { title: t('Unstaked!'), text: t('Your earnings have also been harvested to your wallet') },
  })

  return (
    <Modal title={useLp ? t('Unstake LP tokens') : t('Unstake tokens')} onDismiss={onDismiss}>
      <StakeAmountForm form={form} symbol={tokenName} inputTitle={t('Unstake')} onDismiss={onDismiss} />
    </Modal>
  )
}

export default PoolWithdrawModal
