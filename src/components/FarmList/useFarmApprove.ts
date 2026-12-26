import { useCallback, useState } from 'react'
import { fetchFarmUserDataAsync } from 'state/farms'
import { Farm } from 'state/types'
import { useTranslation } from 'contexts/Localization'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import useApprovePool from 'hooks/useApprovePool'
import { useERC20 } from 'hooks/useContract'
import useToast from 'hooks/useToast'
import { getAddress } from 'utils/addressHelpers'
import { trackEvent } from 'utils/analytics'
import { getFunnelParams } from './helpers'

/**
 * Approve flow for a farm's staking token: tracks the pending state, announces
 * success, and refreshes the farm user data so the UI moves on to staking.
 * Errors and wallet rejections are toasted by `useApprovePool`.
 */
const useFarmApprove = (farm: Farm) => {
  const { pid, lpSymbol, isTokenOnly } = farm
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()
  const { toastSuccess } = useToast()
  const lpContract = useERC20(getAddress(farm.lpAddresses))
  const { onApprove } = useApprovePool(lpContract, `Approve ${lpSymbol}`)
  const [requestedApproval, setRequestedApproval] = useState(false)

  const handleApprove = useCallback(async () => {
    setRequestedApproval(true)
    const params = getFunnelParams({ pid, lpSymbol, isTokenOnly })
    trackEvent('approve_start', params)
    try {
      const approved = await onApprove()
      trackEvent(approved ? 'approve_success' : 'approve_error', params)
      if (approved) {
        toastSuccess(
          t('%symbol% approved', { symbol: lpSymbol }),
          isTokenOnly
            ? t('You can now stake in the %symbol% pool!', { symbol: lpSymbol })
            : t('You can now stake in this farm.'),
        )
        fetchFarmUserDataAsync({ account, pids: [pid] })
      }
    } finally {
      setRequestedApproval(false)
    }
  }, [onApprove, toastSuccess, t, lpSymbol, isTokenOnly, account, pid])

  return { handleApprove, requestedApproval }
}

export default useFarmApprove
