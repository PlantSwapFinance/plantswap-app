import type BigNumber from 'bignumber.js'
import React, { useState } from 'react'
import { Box, ButtonMenu, ButtonMenuItem, Modal, LinkExternal, Text } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import StakeAmountForm from './StakeAmountForm'
import useStakeAmount from './useStakeAmount'
import ZapPanel from './Zap/ZapPanel'
import PairPanel from './Zap/PairPanel'
import { ZapTarget } from './Zap/useZapTarget'

export interface PoolDepositModalProps {
  max: BigNumber
  onConfirm: (amount: string) => Promise<void> | void
  onDismiss?: () => void
  tokenName?: string
  addLiquidityUrl?: string
  depositFee?: number
  /**
   * Identifier used in the fee notice and success toast ("farm" or "garden").
   * Both `/farms` and `/gardens` use the same masterchef pool.
   */
  featureLabel?: 'farm' | 'garden'
  /**
   * When true the modal title reads "Stake LP tokens"; otherwise "Stake tokens".
   * LP pools stake an LP token; single-token pools stake the token directly.
   */
  useLp?: boolean
  /**
   * The LP pair of the pool. When set, the modal offers two more tabs: one that adds both tokens of
   * the pair as liquidity and stakes the LP, and one that converts any token into this LP and stakes
   * it. Leave it out for single-token pools.
   */
  zap?: ZapTarget
}

type DepositMode = 'lp' | 'pair' | 'zap'
const DEPOSIT_MODES: DepositMode[] = ['lp', 'pair', 'zap']

const PoolDepositModal: React.FC<PoolDepositModalProps> = ({
  max,
  onConfirm,
  onDismiss,
  tokenName = '',
  addLiquidityUrl,
  depositFee,
  featureLabel = 'farm',
  useLp = true,
  zap,
}) => {
  const [mode, setMode] = useState<DepositMode>('lp')
  const { t } = useTranslation()
  const form = useStakeAmount({
    max,
    onConfirm,
    onDismiss,
    success: { title: t('Staked!'), text: t(`Your funds have been staked in the ${featureLabel}`) },
  })
  const panelProps = { lpSymbol: tokenName, onStake: onConfirm, onDismiss, featureLabel }

  const title = useLp ? t('Stake LP tokens') : t('Stake tokens')

  return (
    <Modal title={title} onDismiss={onDismiss}>
      {zap && (
        <Box mb="16px">
          <ButtonMenu
            scale="sm"
            variant="subtle"
            fullWidth
            activeIndex={DEPOSIT_MODES.indexOf(mode)}
            onItemClick={(index) => setMode(DEPOSIT_MODES[index])}
          >
            <ButtonMenuItem>{t('I have LP')}</ButtonMenuItem>
            <ButtonMenuItem>{t('I have both')}</ButtonMenuItem>
            <ButtonMenuItem>{t('Convert any token')}</ButtonMenuItem>
          </ButtonMenu>
        </Box>
      )}
      {depositFee > 0 && (
        <Text>
          {t('This %featureLabel% has a %depositFee% deposit fee!', {
            featureLabel,
            depositFee: `${depositFee / 100}%`,
          })}
        </Text>
      )}
      {zap && mode === 'pair' && <PairPanel target={zap} {...panelProps} />}
      {zap && mode === 'zap' && <ZapPanel target={zap} {...panelProps} />}
      {(!zap || mode === 'lp') && (
        <>
          <StakeAmountForm
            form={form}
            symbol={tokenName}
            inputTitle={t('Stake')}
            addLiquidityUrl={addLiquidityUrl}
            onDismiss={onDismiss}
          />
          <LinkExternal href={addLiquidityUrl} style={{ alignSelf: 'center' }}>
            {t('Get %symbol%', { symbol: tokenName })}
          </LinkExternal>
        </>
      )}
    </Modal>
  )
}

export default PoolDepositModal
