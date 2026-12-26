import type { Contract, JsonRpcSigner } from 'ethers'
import { callWithEstimateGas } from 'utils/calls/estimateGas'
import useSendTx from './useSendTx'

interface OwnerCallOptions {
  /** Gas limit when the estimation fails. Without one, a failed estimation stops the call. */
  fallbackGasLimit?: number
}

/**
 * Sends owner calls to one contract. `onSettled` runs after each one, confirmed or not, to reread the contract.
 * `pending` is the key of the call in flight.
 */
const useOwnerCalls = (
  getContract: (signer: JsonRpcSigner) => Contract,
  onSettled: () => void,
  options: OwnerCallOptions = {},
) => {
  const { send, pending } = useSendTx()

  /** Resolves to whether the transaction was confirmed. `args` may be a function when they have to be read first. */
  const call = async (
    key: string,
    summary: string,
    method: string,
    args: unknown[] | (() => Promise<unknown[]>),
    { fallbackGasLimit }: OwnerCallOptions = options,
  ) => {
    const ok = await send(key, summary, async (signer) =>
      callWithEstimateGas(getContract(signer), method, typeof args === 'function' ? await args() : args, {
        fallbackGasLimit,
      }),
    )
    onSettled()
    return ok
  }

  return { call, pending }
}

/** What a setting needs to send its call. */
export interface OwnerControls extends ReturnType<typeof useOwnerCalls> {
  /** Another call is in flight, or the connected wallet is not the owner. */
  disabled: boolean
}

export default useOwnerCalls
