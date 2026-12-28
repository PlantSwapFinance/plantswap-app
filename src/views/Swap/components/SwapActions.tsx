import type { Currency } from '@pancakeswap/sdk'
import { Box, Button, Text } from '@plantswap/uikit'
import { GreyCard } from 'components/Card'
import ConnectWalletButton from 'components/ConnectWalletButton'
import Column from 'components/Layout/Column'
import { AutoRow, RowBetween } from 'components/Layout/Row'
import CircleLoader from 'components/Loader/CircleLoader'
import LowBnbBalanceNotice from 'components/LowBnbBalanceNotice'
import ProgressSteps from 'components/ProgressSteps'
import { useTranslation } from 'contexts/Localization'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import { ApprovalState } from 'hooks/useApproveCallback'
import useWrapCallback, { WrapType } from 'hooks/useWrapCallback'
import { useExpertModeManager, useUserSingleHopOnly } from 'state/user/hooks'
import { SwapCallbackError } from './styleds'
import translateMessage from 'utils/translateMessage'

interface SwapActionsProps {
  isUnsupported: boolean
  wrap: ReturnType<typeof useWrapCallback>
  /** An amount and both tokens are set, but no route connects them. */
  isRouteMissing: boolean
  inputCurrency?: Currency
  inputError?: string
  approval: ApprovalState
  /** The user approved in this session: keep both steps on screen until the token changes. */
  approvalSubmitted: boolean
  onApprove: () => void
  priceImpactSeverity: number
  swapCallbackError: string | null
  /** Swaps right away in expert mode, opens the confirmation otherwise. */
  onSwap: () => void
  swapErrorMessage?: string
}

/** The buttons under the swap form: whichever step the user has to take next. */
const SwapActions = (props: SwapActionsProps) => {
  const { inputError, approval, approvalSubmitted, priceImpactSeverity, swapErrorMessage } = props
  const [isExpertMode] = useExpertModeManager()

  const isImpactBlocked = priceImpactSeverity > 3 && !isExpertMode

  // show approve flow when: no error on inputs, not approved or pending, or approved in current session
  // never show if price impact is above threshold in non expert mode
  const showApproveFlow =
    !inputError &&
    (approval === ApprovalState.NOT_APPROVED ||
      approval === ApprovalState.PENDING ||
      (approvalSubmitted && approval === ApprovalState.APPROVED)) &&
    !isImpactBlocked

  return (
    <Box mt="1rem">
      {!props.isUnsupported && <LowBnbBalanceNotice mb="12px" />}
      <NextStep {...props} isImpactBlocked={isImpactBlocked} showApproveFlow={showApproveFlow} />
      {showApproveFlow && (
        <Column style={{ marginTop: '1rem' }}>
          <ProgressSteps steps={[approval === ApprovalState.APPROVED]} />
        </Column>
      )}
      {isExpertMode && swapErrorMessage ? <SwapCallbackError error={swapErrorMessage} /> : null}
    </Box>
  )
}

const NextStep = ({
  isUnsupported,
  wrap,
  isRouteMissing,
  inputCurrency,
  inputError,
  approval,
  approvalSubmitted,
  onApprove,
  priceImpactSeverity,
  swapCallbackError,
  onSwap,
  isImpactBlocked,
  showApproveFlow,
}: SwapActionsProps & { isImpactBlocked: boolean; showApproveFlow: boolean }) => {
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()
  const [singleHopOnly] = useUserSingleHopOnly()

  if (isUnsupported) {
    return (
      <Button width="100%" disabled mb="4px">
        {t('Unsupported Asset')}
      </Button>
    )
  }

  if (!account) {
    return <ConnectWalletButton width="100%" />
  }

  if (wrap.wrapType !== WrapType.NOT_APPLICABLE) {
    return (
      <Button width="100%" disabled={Boolean(wrap.inputError)} onClick={wrap.execute}>
        {wrap.inputError
          ? translateMessage(t, wrap.inputError)
          : wrap.wrapType === WrapType.WRAP
            ? t('Wrap')
            : t('Unwrap')}
      </Button>
    )
  }

  if (isRouteMissing) {
    return (
      <GreyCard style={{ textAlign: 'center' }}>
        <Text color="textSubtle" mb="4px">
          {t('Insufficient liquidity for this trade.')}
        </Text>
        {singleHopOnly && (
          <Text color="textSubtle" mb="4px">
            {t('Try enabling multi-hop trades.')}
          </Text>
        )}
      </GreyCard>
    )
  }

  const swapLabel = priceImpactSeverity > 2 ? t('Swap Anyway') : t('Swap')

  // An input error or a blocked price impact never gets here, see showApproveFlow.
  if (showApproveFlow) {
    return (
      <RowBetween>
        <Button
          variant={approval === ApprovalState.APPROVED ? 'success' : 'primary'}
          onClick={onApprove}
          disabled={approval !== ApprovalState.NOT_APPROVED || approvalSubmitted}
          width="48%"
        >
          {approval === ApprovalState.PENDING ? (
            <AutoRow gap="6px" justify="center">
              {t('Enabling')} <CircleLoader stroke="white" />
            </AutoRow>
          ) : approvalSubmitted && approval === ApprovalState.APPROVED ? (
            t('Enabled')
          ) : (
            t('Enable %asset%', { asset: inputCurrency?.symbol ?? '' })
          )}
        </Button>
        <Button
          variant={priceImpactSeverity > 2 ? 'danger' : 'primary'}
          onClick={onSwap}
          width="48%"
          id="swap-button"
          disabled={approval !== ApprovalState.APPROVED}
        >
          {swapLabel}
        </Button>
      </RowBetween>
    )
  }

  return (
    <Button
      variant={!inputError && priceImpactSeverity > 2 && !swapCallbackError ? 'danger' : 'primary'}
      onClick={onSwap}
      id="swap-button"
      width="100%"
      disabled={Boolean(inputError) || isImpactBlocked || Boolean(swapCallbackError)}
    >
      {inputError || (isImpactBlocked ? t('Price Impact Too High') : swapLabel)}
    </Button>
  )
}

export default SwapActions
