import { useBlocksPerYear } from 'state/block/hooks'
import { usePriceCakeBusd, usePricePlantBusd } from 'state/farms/hooks'
import { VerticalGarden } from 'state/types'
import { getTokenPrices, getVerticalGardenAprs } from '../helpers'

/** The prices of a garden's tokens in USD, and the APRs that follow from them. */
const useVerticalGardenPrices = (verticalGarden: VerticalGarden) => {
  const plantPrice = usePricePlantBusd()
  const cakePrice = usePriceCakeBusd()
  const blocksPerYear = useBlocksPerYear()

  return {
    plantPrice: plantPrice.toNumber(),
    ...getTokenPrices(verticalGarden, cakePrice),
    ...getVerticalGardenAprs(verticalGarden, plantPrice, cakePrice, blocksPerYear),
  }
}

export default useVerticalGardenPrices
