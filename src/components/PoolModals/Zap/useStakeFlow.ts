import { useState } from 'react'
import { useTranslation } from 'contexts/Localization'
import useToast from 'hooks/useToast'
import { getTxErrorToast, isUserRejected } from 'utils/txError'
import translateMessage from 'utils/translateMessage'

export type StepState = 'todo' | 'active' | 'done'

/** What a panel that builds an LP token and stakes it gets from the deposit modal. */
export interface StakePanelProps {
  lpSymbol: string
  onStake: (amount: string) => Promise<void> | void
  onDismiss?: () => void
  featureLabel: 'farm' | 'garden'
}

const MAX_REASON_LENGTH = 160

/**
 * Runs a series of transactions that ends with staking, and keeps which of them is waiting, which are
 * done, and why it stopped.
 */
const useStakeFlow = <Step extends string>({
  lpSymbol,
  onDismiss,
  featureLabel,
}: Pick<StakePanelProps, 'lpSymbol' | 'onDismiss' | 'featureLabel'>) => {
  const { t } = useTranslation()
  const { toastSuccess, toastError } = useToast()
  const [pending, setPending] = useState(false)
  const [activeStep, setActiveStep] = useState<Step | null>(null)
  const [doneSteps, setDoneSteps] = useState<Step[]>([])
  const [stopReason, setStopReason] = useState<string | null>(null)

  /** `send` reports each step as it starts, and returns the LP amount it staked. */
  const run = async (send: (onStepStart: (step: Step) => void) => Promise<string>) => {
    // From the click on: the first step only starts once the wallet has answered.
    setPending(true)
    setStopReason(null)
    setDoneSteps([])
    let current: Step | null = null
    try {
      const staked = await send((step) => {
        if (current) {
          const finished = current
          setDoneSteps((previous) => [...previous, finished])
        }
        current = step
        setActiveStep(step)
      })
      toastSuccess(
        t('Staked!'),
        t('%amount% %symbol% was added and staked in the %featureLabel%', {
          amount: Number(staked).toLocaleString(undefined, { maximumFractionDigits: 6 }),
          symbol: lpSymbol,
          featureLabel: t(featureLabel),
        }),
      )
      onDismiss?.()
    } catch (error) {
      console.error(error)
      const { title, description } = getTxErrorToast(error)
      toastError(t(title), t(description))
      if (!isUserRejected(error)) {
        const reason = translateMessage(t, error instanceof Error ? error.message : String(error))
        setStopReason(reason.length > MAX_REASON_LENGTH ? `${reason.slice(0, MAX_REASON_LENGTH)}…` : reason)
      }
    } finally {
      setActiveStep(null)
      setPending(false)
    }
  }

  const getStepState = (step: Step): StepState => {
    if (doneSteps.includes(step)) return 'done'
    return activeStep === step ? 'active' : 'todo'
  }

  return {
    run,
    getStepState,
    pending,
    /** Why the last run stopped, unless the user rejected it. */
    stopReason,
    clearStopReason: () => setStopReason(null),
  }
}

export default useStakeFlow
