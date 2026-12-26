import { FarmConfig } from 'config/constants/types'
import { getBscScanLink } from 'utils'
import { getAddress } from 'utils/addressHelpers'
import getLiquidityUrlPathParts from 'utils/getLiquidityUrlPathParts'

/**
 * Route where a user can get a farm's staking token:
 * the swap page for single-token farms, the add-liquidity page for LP farms.
 */
export const getFarmTokenPath = ({
  isTokenOnly,
  token,
  quoteToken,
}: Pick<FarmConfig, 'isTokenOnly' | 'token' | 'quoteToken'>): string => {
  if (isTokenOnly) {
    return `/swap?outputCurrency=${getAddress(token.address)}`
  }
  return `/add/${getLiquidityUrlPathParts({ quoteTokenAddress: quoteToken.address, tokenAddress: token.address })}`
}

export const getFarmContractUrl = (farm: FarmConfig): string => getBscScanLink(getAddress(farm.lpAddresses), 'address')

export const getFarmInfoUrl = (farm: FarmConfig): string => {
  const address = getAddress(farm.lpAddresses)
  return farm.isTokenOnly ? `https://pancakeswap.info/token/${address}` : `https://plantswap.info/pool/${address}`
}
