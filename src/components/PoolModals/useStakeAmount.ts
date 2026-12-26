import { FormEvent, useCallback, useMemo, useState } from 'react'
import type BigNumber from 'bignumber.js'
import { useTranslation } from 'contexts/Localization'
import { getFullDisplayBalance, toSafeBigNumber } from 'utils/formatBalance'
import useToast from 'hooks/useToast'
import { getTxErrorToast } from 'utils/txError'

interface StakeAmountParams {
  max: BigNumber
  /** Sends the transaction. */
  onConfirm: (amount: string) => Promise<void> | void
  onDismiss?: () => void
  /** The toast once it went through. */
  success: { title: string; text: string }
}

/** An amount up to `max`, and the transaction that stakes or unstakes it. */
const useStakeAmount = ({ max, onConfirm, onDismiss, success }: StakeAmountParams) => {
  const { t } = useTranslation()
  const { toastSuccess, toastError } = useToast()
  const [value, setValue] = useState('')
  const [pending, setPending] = useState(false)
  const fullBalance = useMemo(() => getFullDisplayBalance(max), [max])

  // `value` starts as '' — raw `new BigNumber('')` throws and white-screens the modal portal.
  const amount = toSafeBigNumber(value)
  const isValid = amount.isFinite() && !amount.eq(0) && !amount.gt(toSafeBigNumber(fullBalance))

  const onChange = useCallback((e: FormEvent<HTMLInputElement>) => {
    if (e.currentTarget.validity.valid) {
      setValue(e.currentTarget.value.replace(/,/g, '.'))
    }
  }, [])

  const onSelectMax = useCallback(() => setValue(fullBalance), [fullBalance])

  const submit = async () => {
    setPending(true)
    try {
      await onConfirm(value)
      toastSuccess(success.title, success.text)
      onDismiss?.()
    } catch (e) {
      const { title, description } = getTxErrorToast(e)
      toastError(t(title), t(description))
      console.error(e)
    } finally {
      setPending(false)
    }
  }

  return { value, fullBalance, onChange, onSelectMax, isValid, pending, submit }
}

export default useStakeAmount
