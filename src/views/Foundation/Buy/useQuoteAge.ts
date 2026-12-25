import { useEffect, useRef, useState } from 'react'
import { ChainId, Pair, WNATIVE } from '@pancakeswap/sdk'
import { PLANT } from 'config/constants/tokens'
import { PAIR_INTERFACE } from 'hooks/usePairs'
import { toCallKey } from 'state/multicall/actions'
import { useMulticallStore } from 'state/multicall/store'
import { QuoteAge, getQuoteAge } from './quoteAge'

const CHECK_MS = 5000

/** Every pool is read in the same call, so the age of PLANT's main pool is the age of all of them. */
const MAIN_POOL_KEY = toCallKey({
  address: Pair.getAddress(PLANT[ChainId.BSC], WNATIVE[ChainId.BSC]),
  callData: PAIR_INTERFACE.encodeFunctionData('getReserves'),
})

/** Notices when the pools stop being read: a lost connection, a failing node, or a tab that was in the background. */
const useQuoteAge = (): QuoteAge => {
  const blockNumber = useMulticallStore((state) => state.callResults[ChainId.BSC]?.[MAIN_POOL_KEY]?.blockNumber)
  const startedAt = useRef(Date.now())
  const readAt = useRef<number | null>(null)
  const [age, setAge] = useState<QuoteAge>('loading')

  useEffect(() => {
    if (blockNumber) readAt.current = Date.now()
    const check = () => setAge(getQuoteAge(Date.now(), startedAt.current, readAt.current))
    check()
    const timer = window.setInterval(check, CHECK_MS)
    document.addEventListener('visibilitychange', check)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [blockNumber])

  return age
}

export default useQuoteAge
