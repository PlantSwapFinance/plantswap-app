import { useCallback } from 'react'
import BigNumber from 'bignumber.js'
import { fetchVerticalGardensPublicDataAsync, fetchVerticalGardensUserDataAsync } from 'state/actions'
import { useVerticalGarden } from 'hooks/useContract'
import { useTransactionAdder } from 'state/transactions/hooks'
import { useVerticalGardensStore } from 'state/verticalGardens/store'
import { BIG_TEN } from 'utils/bigNumber'
import { submitAndWait, OnTransactionSubmitted } from 'utils/calls'
import useActiveWeb3React from '../../../hooks/useActiveWeb3React'

const verticalUnstake = async (
  verticalGardenContract,
  amount,
  decimals,
  emergencyWithdrawOnly: boolean,
  onSubmitted?: OnTransactionSubmitted,
) => {
  const rawAmount = new BigNumber(amount).times(BIG_TEN.pow(decimals)).integerValue(BigNumber.ROUND_DOWN).toFixed()
  return submitAndWait(
    emergencyWithdrawOnly
      ? verticalGardenContract.emergencyWithdraw(rawAmount)
      : verticalGardenContract.withdraw(rawAmount),
    onSubmitted,
  )
}

const useUnstakeVerticalGarden = (vgId) => {
  const { account } = useActiveWeb3React()
  const verticalGardenContract = useVerticalGarden(vgId)
  const addTransaction = useTransactionAdder()
  const verticalGarden = useVerticalGardensStore((state) => state.data.find((vg) => String(vg.vgId) === String(vgId)))
  const stakingSymbol = verticalGarden?.stakingToken?.symbol
  const emergencyWithdrawOnly = Boolean(verticalGarden?.emergencyWithdrawOnly)

  const handleUnstake = useCallback(
    async (amount: string, decimals: number) => {
      await verticalUnstake(verticalGardenContract, amount, decimals, emergencyWithdrawOnly, (tx) =>
        addTransaction(tx, {
          summary: `Unstake ${amount} ${stakingSymbol ?? 'tokens'} from Vertical Garden`,
        }),
      )

      fetchVerticalGardensUserDataAsync(account).catch(console.error)
      // The next withdrawal is limited by what is left in the pool.
      if (emergencyWithdrawOnly) fetchVerticalGardensPublicDataAsync().catch(console.error)
    },
    [account, verticalGardenContract, addTransaction, stakingSymbol, emergencyWithdrawOnly],
  )

  return { onUnstake: handleUnstake }
}

export default useUnstakeVerticalGarden
