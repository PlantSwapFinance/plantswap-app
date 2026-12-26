import { useCallback } from 'react'
import { fetchVerticalGardensPublicDataAsync, fetchVerticalGardensUserDataAsync } from 'state/actions'
import { useVerticalGarden } from 'hooks/useContract'
import { useTransactionAdder } from 'state/transactions/hooks'
import { useVerticalGardensStore } from 'state/verticalGardens/store'
import { VERTICALGARDEN_GAS_LIMIT } from 'config'
import { submitAndWait } from 'utils/calls'
import useActiveWeb3React from '../../../hooks/useActiveWeb3React'

const options = {
  gasLimit: VERTICALGARDEN_GAS_LIMIT,
}

const useUpdateVerticalGarden = (vgId: number) => {
  const { account } = useActiveWeb3React()
  const verticalGardenContract = useVerticalGarden(vgId)
  const addTransaction = useTransactionAdder()
  const stakingSymbol = useVerticalGardensStore(
    (state) => state.data.find((vg) => vg.vgId === vgId)?.stakingToken?.symbol,
  )

  const handleUpdate = useCallback(async () => {
    await submitAndWait(verticalGardenContract.updateGarden(options), (tx) =>
      addTransaction(tx, { summary: `Update ${stakingSymbol ?? 'tokens'} Vertical Garden rewards` }),
    )
    // The update changes what the garden and the wallet have pending.
    fetchVerticalGardensPublicDataAsync().catch(console.error)
    fetchVerticalGardensUserDataAsync(account).catch(console.error)
  }, [account, verticalGardenContract, addTransaction, stakingSymbol])

  return { onUpdate: handleUpdate }
}

export default useUpdateVerticalGarden
