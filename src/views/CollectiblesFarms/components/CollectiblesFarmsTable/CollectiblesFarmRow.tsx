import React from 'react'
import { useMatchBreakpoints } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import ActionPanel from 'components/PoolList/ActionPanel'
import { AprCell, NameCell, TotalStakedCell } from 'components/PoolList/cells'
import { DetailRow } from 'components/PoolList/details'
import { PoolTableRow } from 'components/PoolList/PoolTable'
import { PanelStake } from 'components/PoolList/staking'
import { CollectiblesFarm } from 'state/types'
import { getBalanceNumber } from 'utils/formatBalance'
import { getStakedCount, getTitles } from '../../helpers'
import useCollectiblesFarmStaking from '../../hooks/useCollectiblesFarmStaking'
import CollectiblesFarmApr from '../CollectiblesFarmApr'
import { CollectiblesFarmLinks, CollectiblesTotalStaked } from '../CollectiblesFarmDetails'
import CollectiblesFarmImage from '../CollectiblesFarmImage'
import Harvest from './ActionPanel/Harvest'
import EarningsCell from './Cells/EarningsCell'

interface CollectiblesFarmRowProps {
  collectiblesFarm: CollectiblesFarm
  account: string
  userDataLoaded: boolean
}

const CollectiblesFarmPanel: React.FC<CollectiblesFarmRowProps & { expanded: boolean }> = ({
  collectiblesFarm,
  account,
  userDataLoaded,
  expanded,
}) => {
  const { t } = useTranslation()
  const { isXs, isSm, isMd } = useMatchBreakpoints()
  const staking = useCollectiblesFarmStaking(collectiblesFarm)

  return (
    <ActionPanel
      expanded={expanded}
      info={
        <>
          {(isXs || isSm) && (
            <DetailRow label={t('APR')}>
              <CollectiblesFarmApr collectiblesFarm={collectiblesFarm} />
            </DetailRow>
          )}
          {(isXs || isSm || isMd) && <CollectiblesTotalStaked collectiblesFarm={collectiblesFarm} />}
          <CollectiblesFarmLinks collectiblesFarm={collectiblesFarm} account={account} />
        </>
      }
    >
      <Harvest {...collectiblesFarm} userDataLoaded={userDataLoaded} />
      <PanelStake staking={staking} />
    </ActionPanel>
  )
}

const CollectiblesFarmRow: React.FC<CollectiblesFarmRowProps> = ({ collectiblesFarm, account, userDataLoaded }) => {
  const { t } = useTranslation()
  const { isLg, isXl } = useMatchBreakpoints()
  const { description, stakingRewardToken, totalStaked, isFinished } = collectiblesFarm

  return (
    <PoolTableRow
      renderPanel={(expanded) => (
        <CollectiblesFarmPanel
          collectiblesFarm={collectiblesFarm}
          account={account}
          userDataLoaded={userDataLoaded}
          expanded={expanded}
        />
      )}
    >
      <NameCell
        image={<CollectiblesFarmImage collectiblesFarm={collectiblesFarm} />}
        {...getTitles(collectiblesFarm, t)}
        description={t(description)}
        isStaked={getStakedCount(collectiblesFarm) > 0}
        isFinished={isFinished}
      />
      <EarningsCell collectiblesFarm={collectiblesFarm} account={account} userDataLoaded={userDataLoaded} />
      <AprCell label={`${stakingRewardToken.symbol} ${t('APR')}`}>
        <CollectiblesFarmApr collectiblesFarm={collectiblesFarm} />
      </AprCell>
      {(isLg || isXl) && (
        <TotalStakedCell
          label={t('Total collectibles staked')}
          amount={totalStaked === undefined ? undefined : getBalanceNumber(totalStaked, 0)}
          symbol="NFT"
        />
      )}
    </PoolTableRow>
  )
}

export default CollectiblesFarmRow
