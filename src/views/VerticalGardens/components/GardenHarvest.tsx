import React from 'react'
import { Box } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import { ActionTitle } from 'components/PoolList/staking'
import StakingHarvestActionPanel from 'components/StakingHarvestActionPanel'
import { VerticalGarden } from 'state/types'
import { useVerticalGardensStore } from 'state/verticalGardens/store'
import useActiveWeb3React from '../../../hooks/useActiveWeb3React'
import { earnsPlant } from '../helpers'
import useVerticalGardenEarnings from '../hooks/useVerticalGardenEarnings'

/** Both rewards of a garden, with the button that harvests them together. */
const GardenHarvest: React.FC<{ verticalGarden: VerticalGarden }> = ({ verticalGarden }) => {
  const { t } = useTranslation()
  const { account } = useActiveWeb3React()
  const userDataLoaded = useVerticalGardensStore((state) => state.userDataLoaded)
  const { reward, plant } = useVerticalGardenEarnings(verticalGarden)
  const rewards = earnsPlant(verticalGarden) ? [reward, plant] : [reward]
  // One button is enough. It stands on the first reward there is something of.
  const harvested = rewards.find(({ earnings }) => earnings.hasEarnings) ?? reward

  return (
    <>
      {rewards.map((item) => (
        <Box key={item.token.symbol} mb="8px">
          <StakingHarvestActionPanel
            wrapInContainer={false}
            hideButton={item !== harvested || !item.harvestModal}
            earnings={item.earnings.raw}
            earningsToken={item.token}
            earningsTokenPrice={item.price}
            isCompoundPool={false}
            // Without a wallet there is nothing to wait for.
            userDataLoaded={userDataLoaded || !account}
            collectModalNode={item.harvestModal}
            title={<ActionTitle highlighted={item.token.symbol}>{t('Earned')}</ActionTitle>}
          />
        </Box>
      ))}
    </>
  )
}

export default GardenHarvest
