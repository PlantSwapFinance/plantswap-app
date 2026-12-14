import { useCallback } from 'react'
import { useMasterchef } from 'hooks/useContract'
import { callWithEstimateGas } from 'utils/calls'

// `add(..., withUpdate = true)` runs massUpdatePools over every pool, so the gas
// needed grows with the pool count: estimate it rather than use a fixed limit. No fallback limit:
// a fixed one would run out of gas the same way, so a failed estimation is thrown.
const createFarm = async (masterGardenerContract, lpTokenAddress, allocPoint, depositFee, withUpdate) => {
  const tx = await callWithEstimateGas(masterGardenerContract, 'add', [
    allocPoint,
    lpTokenAddress,
    depositFee,
    withUpdate,
  ])
  const receipt = await tx.wait()
  return receipt.status
}

const useAddFarms = (lpTokenAddress, allocPoint, depositFee, withUpdate) => {
  const masterGardenerContract = useMasterchef()

  const handleAddFarm = useCallback(
    async () => createFarm(masterGardenerContract, lpTokenAddress, allocPoint, depositFee, withUpdate),
    [masterGardenerContract, lpTokenAddress, allocPoint, depositFee, withUpdate],
  )

  return { onAddFarms: handleAddFarm }
}

export default useAddFarms
