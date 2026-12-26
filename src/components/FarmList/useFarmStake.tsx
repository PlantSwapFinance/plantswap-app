import BigNumber from 'bignumber.js'
import { useModal } from '@plantswap/uikit'
import { PoolDepositModal, PoolWithdrawModal, useZapTarget } from 'components/PoolModals'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import useStakePool from 'hooks/useStakePool'
import useUnstakePool from 'hooks/useUnstakePool'
import { fetchFarmUserDataAsync } from 'state/farms'
import { Farm } from 'state/types'
import { getErrorReason, trackEvent } from 'utils/analytics'
import { getFarmTokenPath } from './farmUrls'
import { getFunnelParams } from './helpers'

/**
 * The wallet's stake in a farm or a garden, and the modals that change it. Shared by the card and
 * the table row. Both kinds deposit into the MasterGardener: a farm its LP token, which the deposit
 * modal can also build from the pair, a garden its single token.
 */
const useFarmStake = (farm: Farm) => {
  const { pid, lpSymbol, isTokenOnly, userData } = farm
  const { account } = useActiveWeb3React()
  const { onStake } = useStakePool(pid)
  const { onUnstake } = useUnstakePool(pid)
  const zapTarget = useZapTarget(farm)

  const tokenBalance = new BigNumber(userData?.tokenBalance ?? 0)
  const stakedBalance = new BigNumber(userData?.stakedBalance ?? 0)

  const refresh = () => {
    fetchFarmUserDataAsync({ account, pids: [pid] })
  }

  const handleStake = async (amount: string) => {
    const params = getFunnelParams(farm)
    trackEvent('stake_start', params)
    try {
      await onStake(amount)
    } catch (e) {
      trackEvent('stake_error', { ...params, reason: getErrorReason(e) })
      throw e
    }
    trackEvent('stake_success', params)
    refresh()
  }

  const handleUnstake = async (amount: string) => {
    await onUnstake(amount)
    refresh()
  }

  const [onPresentDeposit] = useModal(
    <PoolDepositModal
      max={tokenBalance}
      onConfirm={handleStake}
      tokenName={lpSymbol}
      addLiquidityUrl={getFarmTokenPath(farm)}
      depositFee={farm.depositFee}
      featureLabel={isTokenOnly ? 'garden' : 'farm'}
      useLp={!isTokenOnly}
      zap={zapTarget}
    />,
  )
  const [onPresentWithdraw] = useModal(
    <PoolWithdrawModal max={stakedBalance} onConfirm={handleUnstake} tokenName={lpSymbol} useLp={!isTokenOnly} />,
  )

  return {
    account,
    tokenBalance,
    stakedBalance,
    isApproved: new BigNumber(userData?.allowance ?? 0).isGreaterThan(0),
    onPresentDeposit,
    onPresentWithdraw,
  }
}

export default useFarmStake
