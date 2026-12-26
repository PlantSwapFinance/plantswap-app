import { Staking, useStakeModals } from 'components/PoolList/staking'
import Balance from 'components/Balance'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import { useCollectiblesFarmsUserDataLoaded } from 'state/collectiblesFarms/hooks'
import { useGetCollectibles } from 'state/hooks'
import { CollectiblesFarm } from 'state/types'
import StakeModal from '../components/CollectiblesFarmCard/Modals/StakeModal'
import { getStakedCount } from '../helpers'

/** The wallet's collectibles in a farm, as the shared stake actions need them. The modal asks for the approval. */
const useCollectiblesFarmStaking = (collectiblesFarm: CollectiblesFarm): Staking => {
  const { nftsInWallet } = useGetCollectibles()
  const { account } = useActiveWeb3React()
  const isLoading = !useCollectiblesFarmsUserDataLoaded(account)
  const stakedCount = getStakedCount(collectiblesFarm)
  const { onStake, onUnstake } = useStakeModals({
    symbol: 'Gardeners',
    hasTokens: nftsInWallet.length > 0,
    stakeModal: <StakeModal collectiblesFarm={collectiblesFarm} />,
    unstakeModal: <StakeModal collectiblesFarm={collectiblesFarm} isRemovingStake />,
  })

  return {
    symbol: 'NFT',
    stakedAmount: <Balance lineHeight="1" bold fontSize="20px" decimals={0} value={stakedCount} />,
    isLoading,
    isStaked: stakedCount > 0,
    isFinished: collectiblesFarm.isFinished,
    onStake,
    onUnstake,
  }
}

export default useCollectiblesFarmStaking
