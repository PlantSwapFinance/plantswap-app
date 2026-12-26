import { useCallback } from 'react'
import { useMasterchef } from 'hooks/useContract'
import { callWithEstimateGas } from 'utils/calls'

/** Wraps `masterGardener.add(allocPoint, lpToken, depositFeeBP, withUpdate)`. Only the owner may call it. */
const useAddFarm = () => {
  const masterGardenerContract = useMasterchef()

  const onAddFarm = useCallback(
    async (lpTokenAddress: string, allocPoint: string | number, depositFeeBP: number, withUpdate: boolean) => {
      // `withUpdate = true` runs massUpdatePools over every pool, so the gas needed grows with the
      // pool count: estimate it rather than use a fixed limit. No fallback limit either: a fixed one
      // would run out of gas the same way, so a failed estimation is thrown.
      const tx = await callWithEstimateGas(masterGardenerContract, 'add', [
        allocPoint,
        lpTokenAddress,
        depositFeeBP,
        withUpdate,
      ])
      // Throws if the transaction reverts.
      await tx.wait()
    },
    [masterGardenerContract],
  )

  return { onAddFarm }
}

export default useAddFarm
