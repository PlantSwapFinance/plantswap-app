import { useCallback, useState } from 'react'
import { useAppDispatch } from 'state'
import { fetchFarmUserDataAsync } from 'state/farms'
import { originOf, useEffects3D } from 'components/Effects3D'
import { useTranslation } from 'contexts/Localization'
import useActiveWeb3React from './useActiveWeb3React'
import useHarvestPool from './useHarvestPool'
import useToast from './useToast'

/**
 * Everything the Harvest button of a farm or a garden does: the transaction,
 * its toasts, the coin burst and the refresh. Shared, so harvesting is the
 * same wherever it is started from.
 *
 * `earnings` is the pending PLANT, in whole tokens.
 */
const useHarvestFarmAction = (pid: number, earnings: number) => {
  const { account } = useActiveWeb3React()
  const { toastSuccess, toastError } = useToast()
  const { play } = useEffects3D()
  const { t } = useTranslation()
  const { onReward } = useHarvestPool(pid)
  const dispatch = useAppDispatch()
  const [pendingTx, setPendingTx] = useState(false)

  /** `button` is where the coins burst from. */
  const harvest = useCallback(
    async (button: Element) => {
      setPendingTx(true)
      try {
        await onReward()
        toastSuccess(
          `${t('Harvested')}!`,
          t('Your %symbol% earnings have been sent to your wallet!', { symbol: 'PLANT' }),
        )
        play('harvest', { origin: originOf(button), amount: earnings })
      } catch (e) {
        toastError(t('Error'), t('Please try again. Confirm the transaction and make sure you are paying enough gas!'))
        console.error(e)
      } finally {
        setPendingTx(false)
      }
      dispatch(fetchFarmUserDataAsync({ account, pids: [pid] }))
    },
    [account, dispatch, earnings, onReward, pid, play, t, toastError, toastSuccess],
  )

  return { harvest, pendingTx }
}

export default useHarvestFarmAction
