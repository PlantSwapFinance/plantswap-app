import React from 'react'
import { createPortal } from 'react-dom'
import { Link as RouterLink } from 'react-router-dom'
import styled from 'styled-components'
import { AutoRenewIcon, Button, Text, useModal } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import { VerticalGardenCategory } from 'config/constants/types'
import useHarvestFarmAction from 'hooks/useHarvestFarmAction'
import { useVerticalGardensStore } from 'state/verticalGardens/store'
import { formatNumber, getBalanceNumber, getFullDisplayBalance, toSafeBigNumber } from 'utils/formatBalance'
import CollectModal from 'views/VerticalGardens/components/VerticalGardenCard/Modals/CollectModal'
import { JOURNEY_LINK_CLASS } from '../scene/journeyStyles'
import type { Hotspots } from './hotspots'
import LandHotspot, { formatAmounts } from './LandHotspot'
import type { LandKind, LandPosition } from './landModel'

const Row = styled.li`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 0;
  border-top: 1px solid ${({ theme }) => theme.colors.input};

  &[hidden] {
    display: none;
  }
`

const NameLink = styled(RouterLink)`
  color: ${({ theme }) => theme.colors.primary};
  font-weight: 600;

  &:hover {
    text-decoration: underline;
  }
`

export interface LandRowProps {
  position: LandPosition
  /** Folded away in the list. Its crop stays on the land. */
  hidden: boolean
  hotspots: Hotspots
  /** Where the hotspots go. Null where the scene does not run. */
  hotspotLayer: HTMLElement | null
}

interface HarvestProps {
  onHarvest: (origin: Element) => void
  pendingTx?: boolean
}

const useKindLabel = (kind: LandKind): string => {
  const { t } = useTranslation()
  switch (kind) {
    case 'farm':
      return t('Farm')
    case 'garden':
      return t('Garden')
    default:
      return t('Vertical Garden')
  }
}

/** One stake: its row in the panel and, over the scene, its crop. Both harvest the same way. */
const RowContent: React.FC<LandRowProps & HarvestProps> = ({
  position,
  hidden,
  hotspots,
  hotspotLayer,
  onHarvest,
  pendingTx = false,
}) => {
  const { t } = useTranslation()
  const kindLabel = useKindLabel(position.kind)
  const { name, href, stake, rewards, canHarvest } = position
  const disabled = !canHarvest || pendingTx

  return (
    <Row hidden={hidden}>
      <div>
        <Text as="span" display="block" fontSize="14px">
          <NameLink to={href} className={JOURNEY_LINK_CLASS}>
            {name}
          </NameLink>{' '}
          · {kindLabel}
        </Text>
        <Text as="span" display="block" fontSize="14px" color="textSubtle">
          {`${t('Staked')}: ${formatAmounts([stake])} · ${t('Earned')}: ${formatAmounts(rewards)}`}
        </Text>
      </div>
      <Button
        scale="sm"
        disabled={disabled}
        isLoading={pendingTx}
        endIcon={pendingTx ? <AutoRenewIcon spin color="currentColor" /> : null}
        aria-label={`${t('Harvest')} ${name} (${kindLabel})`}
        onClick={(event) => onHarvest(event.currentTarget)}
      >
        {t('Harvest')}
      </Button>
      {hotspotLayer &&
        createPortal(
          <LandHotspot position={position} hotspots={hotspots} disabled={disabled} onHarvest={onHarvest} />,
          hotspotLayer,
        )}
    </Row>
  )
}

/** Farms and gardens send the transaction straight away, as on their pages. */
const FarmRow: React.FC<LandRowProps> = (props) => {
  const { position } = props
  const { harvest, pendingTx } = useHarvestFarmAction(position.sourceId, position.rewards[0].amount)
  return <RowContent {...props} onHarvest={harvest} pendingTx={pendingTx} />
}

/** Vertical gardens open their page's harvest modal first. */
const VerticalGardenRow: React.FC<LandRowProps> = (props) => {
  const { position } = props
  const garden = useVerticalGardensStore((state) => state.data.find(({ vgId }) => vgId === position.sourceId))
  const { vgId, stakingRewardToken, stakingRewardTokenPrice, verticalGardenCategory, userData } = garden
  const earnings = toSafeBigNumber(userData?.estimateReward)
  const [onPresentCollect] = useModal(
    <CollectModal
      formattedBalance={formatNumber(getBalanceNumber(earnings, stakingRewardToken.decimals), 3, 3)}
      fullBalance={getFullDisplayBalance(earnings, stakingRewardToken.decimals)}
      stakingRewardToken={stakingRewardToken}
      earningsDollarValue={getBalanceNumber(
        earnings.multipliedBy(stakingRewardTokenPrice ?? 0),
        stakingRewardToken.decimals,
      )}
      vgId={vgId}
      isBnbPool={verticalGardenCategory === VerticalGardenCategory.BINANCE}
    />,
  )
  return <RowContent {...props} onHarvest={onPresentCollect} />
}

const LandRow: React.FC<LandRowProps> = (props) =>
  props.position.kind === 'verticalGarden' ? <VerticalGardenRow {...props} /> : <FarmRow {...props} />

export default LandRow
