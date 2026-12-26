import { MASTERGARDENERDEVADDRESS } from 'config'
import { Nft } from 'config/constants/types'
import useActiveWeb3React from 'hooks/useActiveWeb3React'
import useMasterGardeningSchoolClaimStatus from 'hooks/useMasterGardeningSchoolClaimStatus'
import { NftVariant } from './selectNfts'

/** NFTs handed out by the MasterGardeningSchool contract, which says who can still claim one. */
const CLAIMABLE_NFTS = [
  'Relax PLANT Farmer',
  'Relax PLANT BNB Gardener',
  'Relax PLANT BUSD Farmer',
  'Relax PLANT USDC Farmer',
  'Relax PLANT CAKE Gardener',
]

/** The market is still being built: outside of its own pages, only the dev wallet sees it. */
export const useCanTradeNft = (variant: NftVariant): boolean => {
  const { account } = useActiveWeb3React()
  return variant === 'market' || account === MASTERGARDENERDEVADDRESS
}

/** Whether the wallet can claim the NFT, read from the contract. Only the collectibles page offers claims. */
export const useNftClaim = (nft: Nft, variant: NftVariant) => {
  const { account } = useActiveWeb3React()
  const isOffered = variant === 'collectibles' && CLAIMABLE_NFTS.includes(nft.identifier)
  // The hook reads nothing for a null id.
  const { isClaimable, refresh } = useMasterGardeningSchoolClaimStatus(isOffered ? nft.variationId : null)

  return { canClaim: Boolean(account) && isClaimable, refreshClaim: refresh }
}
