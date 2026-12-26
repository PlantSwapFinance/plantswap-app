import { BASE_ADD_LIQUIDITY_URL } from 'config'
import { FarmConfig } from 'config/constants/types'
import { getBscScanLink } from 'utils'
import { getAddress } from 'utils/addressHelpers'
import getLiquidityUrlPathParts from 'utils/getLiquidityUrlPathParts'

type StakedFarm = Pick<FarmConfig, 'isTokenOnly' | 'token' | 'quoteToken'>

/**
 * In-app route where a user can get a farm's staking token:
 * the swap page for single-token farms, the add-liquidity page for LP farms.
 */
export const getFarmTokenPath = ({ isTokenOnly, token, quoteToken }: StakedFarm): string => {
  if (isTokenOnly) {
    return `/swap?outputCurrency=${getAddress(token.address)}`
  }
  return `/add/${getLiquidityUrlPathParts({ quoteTokenAddress: quoteToken.address, tokenAddress: token.address })}`
}

/** Same, as a full URL for the links that open a new tab. */
export const getFarmTokenUrl = ({ token, quoteToken }: StakedFarm): string =>
  `${BASE_ADD_LIQUIDITY_URL}/${getLiquidityUrlPathParts({
    quoteTokenAddress: quoteToken.address,
    tokenAddress: token.address,
  })}`

export const getFarmContractUrl = (farm: FarmConfig): string => getBscScanLink(getAddress(farm.lpAddresses), 'address')

export const getFarmInfoUrl = (farm: FarmConfig): string => {
  const address = getAddress(farm.lpAddresses)
  return farm.isTokenOnly ? `https://pancakeswap.info/token/${address}` : `https://plantswap.info/pool/${address}`
}
