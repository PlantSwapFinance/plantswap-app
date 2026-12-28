import type { ReactNode } from 'react'
import styled from 'styled-components'
import { Box, Button, CheckmarkCircleIcon, Flex, Message, Text } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import Dots from 'components/Loader/Dots'
import type { StepState } from './useStakeFlow'
import { ZapRouteState } from './useZapRouteState'
import translateMessage from 'utils/translateMessage'

const StepRow = styled(Flex)<{ state: StepState }>`
  align-items: center;
  gap: 8px;
  opacity: ${({ state }) => (state === 'todo' ? 0.6 : 1)};
`

const StepIndex = styled.span`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  font-size: 12px;
  border: 1px solid ${({ theme }) => theme.colors.textSubtle};
  color: ${({ theme }) => theme.colors.textSubtle};
`

interface StakeFlowFooterProps {
  steps: { id: string; label: string; state: StepState }[]
  lpSymbol: string
  routeState: ZapRouteState
  /** Why the last run stopped, and where the tokens are. */
  error?: string | null
  pending: boolean
  onDismiss?: () => void
  onConfirm: () => void
  confirmDisabled: boolean
  confirmLabel: ReactNode
}

/** The transactions to confirm, what went wrong, and the buttons, below the amounts of a deposit panel. */
const StakeFlowFooter = ({
  steps,
  lpSymbol,
  routeState,
  error,
  pending,
  onDismiss,
  onConfirm,
  confirmDisabled,
  confirmLabel,
}: StakeFlowFooterProps) => {
  const { t } = useTranslation()
  return (
    <>
      <Box mt="16px">
        <Text fontSize="12px" color="textSubtle" bold mb="8px" style={{ textTransform: 'uppercase' }}>
          {t('Transactions to confirm')}
        </Text>
        {steps.map(({ id, label, state }, index) => (
          <StepRow key={id} state={state} mb="6px">
            {state === 'done' ? (
              <CheckmarkCircleIcon color="success" width="20px" />
            ) : (
              <StepIndex>{index + 1}</StepIndex>
            )}
            <Text fontSize="14px" bold={state === 'active'}>
              {state === 'active' ? <Dots>{translateMessage(t, label)}</Dots> : translateMessage(t, label)}
            </Text>
          </StepRow>
        ))}
        <Text fontSize="12px" color="textSubtle" mt="4px">
          {t('Approvals already given are skipped. Dust left over by the pair ratio stays in your wallet.')}
        </Text>
      </Box>

      {routeState === ZapRouteState.INVALID && (
        <Message variant="warning" mt="16px">
          {t('This LP is not from the swap router’s exchange, so it can’t be built here. Use “Get %symbol%” instead.', {
            symbol: lpSymbol,
          })}
        </Message>
      )}
      {error && (
        <Message variant="danger" mt="16px">
          <Text fontSize="14px">{error}</Text>
        </Message>
      )}

      <Flex mt="24px" style={{ gap: '8px' }}>
        <Button variant="secondary" onClick={onDismiss} width="100%" disabled={pending}>
          {t('Cancel')}
        </Button>
        <Button
          width="100%"
          onClick={onConfirm}
          disabled={pending || routeState !== ZapRouteState.VALID || confirmDisabled}
        >
          {pending ? <Dots>{t('Confirming')}</Dots> : confirmLabel}
        </Button>
      </Flex>
    </>
  )
}

export default StakeFlowFooter
