import { useEffect, useState } from 'react'
import { formatUnits } from 'ethers'
import useRefresh from 'hooks/useRefresh'
import { simpleRpcProvider } from 'utils/providers'

/** Gas price a BNB Smart Chain node suggests now, in gwei. Undefined until it is read. */
const useGasPriceGwei = (): { gasPrice?: number; isError: boolean } => {
  const { slowRefresh } = useRefresh()
  const [gasPrice, setGasPrice] = useState<number>()
  const [isError, setIsError] = useState(false)

  useEffect(() => {
    let isCurrent = true
    simpleRpcProvider
      .send('eth_gasPrice', [])
      .then((wei: string) => {
        if (!isCurrent) return
        setGasPrice(Number(formatUnits(wei, 'gwei')))
        setIsError(false)
      })
      .catch(() => {
        if (isCurrent) setIsError(true)
      })
    return () => {
      isCurrent = false
    }
  }, [slowRefresh])

  return { gasPrice, isError }
}

export default useGasPriceGwei
