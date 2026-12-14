import { Interface } from 'ethers'
import { getMulticallContract } from 'utils/contractHelpers'
import { MultiCallResponse } from './types'

export interface Call {
  address: string // Address of the contract
  name: string // Function name on the contract (example: balanceOf)
  params?: any[] // Function params
}

interface MulticallOptions {
  requireSuccess?: boolean
}

const RATE_LIMIT_RETRIES = 3
const RATE_LIMIT_BASE_DELAY_MS = 500

const isRateLimitError = (error: unknown): boolean => {
  const text = error instanceof Error ? `${error.message} ${JSON.stringify((error as any).value ?? '')}` : String(error)
  return /-32005|rate limit|too many requests|\b429\b/i.test(text)
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Retry an RPC read with exponential backoff when the node rate limits it. */
const withRateLimitRetry = async <T>(fn: () => Promise<T>): Promise<T> => {
  for (let attempt = 0; ; attempt++) {
    try {
      // eslint-disable-next-line no-await-in-loop
      return await fn()
    } catch (error) {
      if (attempt >= RATE_LIMIT_RETRIES || !isRateLimitError(error)) {
        throw error
      }
      // eslint-disable-next-line no-await-in-loop
      await wait(RATE_LIMIT_BASE_DELAY_MS * 2 ** attempt + Math.random() * RATE_LIMIT_BASE_DELAY_MS)
    }
  }
}

const multicall = async <T = any>(abi: any[], calls: Call[]): Promise<T> => {
  try {
    const multi = getMulticallContract()
    const itf = new Interface(abi)

    const calldata = calls.map((call) => [call.address.toLowerCase(), itf.encodeFunctionData(call.name, call.params)])
    const { returnData } = await withRateLimitRetry(() => multi.aggregate(calldata))

    const res = returnData.map((call, i) => itf.decodeFunctionResult(calls[i].name, call))

    return res
  } catch (error) {
    // Preserve the original error (e.g. RPC "Failed to fetch") for callers.
    // `new Error(error)` stringifies it to "Error: TypeError: ..." and loses the stack.
    if (error instanceof Error) {
      throw error
    }
    throw new Error(typeof error === 'string' ? error : 'Multicall failed')
  }
}

/**
 * Multicall V2 uses the new "tryAggregate" function. It is different in 2 ways
 *
 * 1. If "requireSuccess" is false multicall will not bail out if one of the calls fails
 * 2. The return inclues a boolean whether the call was successful e.g. [wasSuccessfull, callResult]
 */
export const multicallv2 = async <T = any>(
  abi: any[],
  calls: Call[],
  options: MulticallOptions = { requireSuccess: true },
): Promise<MultiCallResponse<T>> => {
  const { requireSuccess } = options
  const multi = getMulticallContract()
  const itf = new Interface(abi)

  const calldata = calls.map((call) => [call.address.toLowerCase(), itf.encodeFunctionData(call.name, call.params)])
  const returnData = await withRateLimitRetry(() => multi.tryAggregate(requireSuccess, calldata))
  const res = returnData.map((call, i) => {
    const [result, data] = call
    return result ? itf.decodeFunctionResult(calls[i].name, data) : null
  })

  return res
}

export default multicall
