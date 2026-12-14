import BigNumber from 'bignumber.js'
import React, { useCallback, useMemo, useState } from 'react'
import { Box, Button, ButtonMenu, ButtonMenuItem, Modal, LinkExternal, Text } from '@plantswap/uikit'
import { ModalActions, ModalInput } from 'components/Modal'
import { useTranslation } from 'contexts/Localization'
import { getFullDisplayBalance, toSafeBigNumber } from 'utils/formatBalance'
import useToast from 'hooks/useToast'
import { getTxErrorToast } from 'utils/txError'
import ZapPanel from './Zap/ZapPanel'
import PairPanel from './Zap/PairPanel'
import { ZapTarget } from './Zap/useZapTarget'

export interface PoolDepositModalProps {
  max: BigNumber
  onConfirm: (amount: string) => void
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
  const [val, setVal] = useState('')
  const { toastSuccess, toastError } = useToast()
  const [pendingTx, setPendingTx] = useState(false)
  const { t } = useTranslation()
  const fullBalance = useMemo(() => {
    return getFullDisplayBalance(max)
  }, [max])

  // `val` starts as '' — raw `new BigNumber('')` throws and white-screens the modal portal.
  const valNumber = useMemo(() => toSafeBigNumber(val), [val])
  const fullBalanceNumber = useMemo(() => toSafeBigNumber(fullBalance), [fullBalance])

  const handleChange = useCallback(
    (e: React.FormEvent<HTMLInputElement>) => {
      if (e.currentTarget.validity.valid) {
        setVal(e.currentTarget.value.replace(/,/g, '.'))
      }
    },
    [setVal],
  )

  const handleSelectMax = useCallback(() => {
    setVal(fullBalance)
  }, [fullBalance, setVal])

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
      {zap && mode === 'pair' ? (
        <PairPanel
          target={zap}
          lpSymbol={tokenName}
          onStake={onConfirm}
          onDismiss={onDismiss}
          featureLabel={featureLabel}
        />
      ) : zap && mode === 'zap' ? (
        <ZapPanel
          target={zap}
          lpSymbol={tokenName}
          onStake={onConfirm}
          onDismiss={onDismiss}
          featureLabel={featureLabel}
        />
      ) : (
        <>
          <ModalInput
            value={val}
            onSelectMax={handleSelectMax}
            onChange={handleChange}
            max={fullBalance}
            symbol={tokenName}
            addLiquidityUrl={addLiquidityUrl}
            inputTitle={t('Stake')}
          />
          <ModalActions>
            <Button variant="secondary" onClick={onDismiss} width="100%" disabled={pendingTx}>
              {t('Cancel')}
            </Button>
            <Button
              width="100%"
              disabled={pendingTx || !valNumber.isFinite() || valNumber.eq(0) || valNumber.gt(fullBalanceNumber)}
              onClick={async () => {
                setPendingTx(true)
                try {
                  await onConfirm(val)
                  toastSuccess(t('Staked!'), t(`Your funds have been staked in the ${featureLabel}`))
                  onDismiss()
                } catch (e) {
                  const { title: errorTitle, description } = getTxErrorToast(e)
                  toastError(t(errorTitle), t(description))
                  console.error(e)
                } finally {
                  setPendingTx(false)
                }
              }}
            >
              {pendingTx ? t('Confirming') : t('Confirm')}
            </Button>
          </ModalActions>
          <LinkExternal href={addLiquidityUrl} style={{ alignSelf: 'center' }}>
            {t('Get %symbol%', { symbol: tokenName })}
          </LinkExternal>
        </>
      )}
    </Modal>
  )
}

export default PoolDepositModal
