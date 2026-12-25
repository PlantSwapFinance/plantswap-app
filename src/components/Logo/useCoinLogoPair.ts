import { useMemo } from 'react'
import type { Currency } from '@pancakeswap/sdk'
import useCoinLogos from './useCoinLogos'

/**
 * The logos of two tokens for a scene, the same object until one of them changes. Without a token the
 * list is empty, so its coin stays plain.
 */
const useCoinLogoPair = (first: Currency | undefined, second: Currency | undefined): [string[], string[]] => {
  const firstLogos = useCoinLogos(first)
  const secondLogos = useCoinLogos(second)
  const key = JSON.stringify([first ? firstLogos : [], second ? secondLogos : []])
  return useMemo(() => JSON.parse(key), [key])
}

export default useCoinLogoPair
