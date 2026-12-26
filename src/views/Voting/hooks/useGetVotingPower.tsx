import { useState, useEffect } from 'react'
import { BIG_ZERO } from 'utils/bigNumber'
import { getActivePools } from 'utils/calls'
import { getAddress } from 'utils/addressHelpers'
import { simpleRpcProvider } from 'utils/providers'
import BigNumber from 'bignumber.js'
import { getVotingPower } from '../helpers'
import useActiveWeb3React from '../../../hooks/useActiveWeb3React'

interface State {
  verificationHash: string
  plantBalance: BigNumber
  plantVaultBalance: BigNumber
  plantPoolBalance: BigNumber
  poolsBalance: BigNumber
  plantBnbLpBalance: BigNumber
  total: BigNumber
}

const initialState: State = {
  verificationHash: null,
  plantBalance: BIG_ZERO,
  plantVaultBalance: BIG_ZERO,
  plantPoolBalance: BIG_ZERO,
  poolsBalance: BIG_ZERO,
  plantBnbLpBalance: BIG_ZERO,
  total: BIG_ZERO,
}

const fetchVotingPower = async (account: string, block?: number): Promise<State> => {
  const blockNumber = block || (await simpleRpcProvider.getBlockNumber())
  const eligiblePools = await getActivePools(blockNumber)
  const poolAddresses = eligiblePools.map(({ contractAddress }) => getAddress(contractAddress))
  const votingPower = await getVotingPower(account, poolAddresses, blockNumber)

  return {
    verificationHash: votingPower.verificationHash,
    plantBalance: new BigNumber(votingPower.plantBalance),
    plantBnbLpBalance: new BigNumber(votingPower.plantBnbLpBalance),
    plantPoolBalance: new BigNumber(votingPower.plantPoolBalance),
    poolsBalance: new BigNumber(votingPower.poolsBalance),
    plantVaultBalance: new BigNumber(votingPower.plantVaultBalance),
    total: new BigNumber(votingPower.total),
  }
}

const useGetVotingPower = (block?: number, isActive = true): State & { isLoading: boolean } => {
  const { account } = useActiveWeb3React()
  /** The last answer, with the wallet and block it is for. */
  const [answer, setAnswer] = useState<{ account: string; block?: number; votingPower: State }>()

  useEffect(() => {
    if (!account || !isActive) return undefined

    let isCurrent = true
    fetchVotingPower(account, block)
      .catch((error) => {
        console.error('Failed to fetch the voting power', error)
        return initialState
      })
      .then((votingPower) => {
        // The wallet can have changed meanwhile.
        if (isCurrent) setAnswer({ account, block, votingPower })
      })
    return () => {
      isCurrent = false
    }
  }, [account, block, isActive])

  // Compared on render, so that the voting power of the previous wallet is never shown.
  const isAnswered = Boolean(account) && answer?.account === account && answer.block === block

  return { ...(isAnswered ? answer.votingPower : initialState), isLoading: Boolean(account) && !isAnswered }
}

export default useGetVotingPower
