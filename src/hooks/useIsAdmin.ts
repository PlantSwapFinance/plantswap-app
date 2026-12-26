import { MASTERGARDENERDEVADDRESS } from 'config'
import useActiveWeb3React from './useActiveWeb3React'

/** Whether the connected wallet is the team's. It only decides what is shown: the contracts check their own rights. */
const useIsAdmin = (): boolean => {
  const { account } = useActiveWeb3React()
  return account === MASTERGARDENERDEVADDRESS
}

export default useIsAdmin
