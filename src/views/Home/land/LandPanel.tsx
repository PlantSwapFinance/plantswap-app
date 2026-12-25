import React, { useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import styled from 'styled-components'
import { Button, Heading, Text } from '@plantswap/uikit'
import { useTranslation } from 'contexts/Localization'
import type { Hotspots } from './hotspots'
import LandRow from './LandRow'
import type { Land } from './useLand'

/** More stakes than this are folded away, to keep the hero on one screen. */
const ROWS_SHOWN = 3

const Panel = styled.section`
  margin-top: 24px;
  max-width: 480px;
`

const List = styled.ul`
  margin-top: 8px;
  list-style: none;
`

/** Around the button and not on it: `as` on a styled Button would replace the Button itself. */
const StakeLink = styled.div`
  margin-top: 8px;
`

const FoldButton = styled(Button)`
  padding: 0;
`

const formatUsd = (value: number): string =>
  `$${value.toLocaleString(undefined, { maximumFractionDigits: value < 100 ? 2 : 0 })}`

interface LandPanelProps {
  land: Land
  hotspots: Hotspots
  hotspotLayer: HTMLElement | null
}

/**
 * The land of the connected wallet in words: what the scene shows, for
 * everyone, and all there is where the scene does not run (phones, reduced
 * motion, 3D effects off).
 */
const LandPanel: React.FC<LandPanelProps> = ({ land, hotspots, hotspotLayer }) => {
  const { t } = useTranslation()
  const [showAll, setShowAll] = useState(false)
  const { status, positions, totalUsd, incomplete } = land

  if (status === 'demo') return null

  // Only the list is sorted: on the land, crops keep their place when prices move.
  const rows = [...positions].sort((a, b) => (b.stakeUsd ?? 0) - (a.stakeUsd ?? 0))

  return (
    <Panel aria-labelledby="your-land">
      <Heading as="h2" id="your-land" scale="md">
        {t('Your land')}
      </Heading>
      <div role="status">
        {status === 'loading' && <Text color="textSubtle">{t('Reading your stakes…')}</Text>}
        {status === 'failed' && (
          <Text color="textSubtle">{t('Your stakes could not be read. The page tries again every minute.')}</Text>
        )}
        {status === 'ready' && positions.length === 0 && (
          <Text color="textSubtle">{t('You have a seed and nothing staked yet. Stake to make it grow.')}</Text>
        )}
        {totalUsd > 0 && positions.length > 0 && (
          <Text color="textSubtle">{t('Total stake: about %value%', { value: formatUsd(totalUsd) })}</Text>
        )}
        {incomplete && (
          <Text color="textSubtle">{t('Some of your stakes could not be read, so there may be more.')}</Text>
        )}
      </div>
      {status === 'ready' && positions.length === 0 && (
        <StakeLink>
          <Button as={RouterLink} to="/gardens" scale="sm">
            {t('Start staking')}
          </Button>
        </StakeLink>
      )}
      {positions.length > 0 && (
        <List>
          {rows.map((position, i) => (
            <LandRow
              key={position.id}
              position={position}
              hidden={!showAll && i >= ROWS_SHOWN}
              hotspots={hotspots}
              hotspotLayer={hotspotLayer}
            />
          ))}
        </List>
      )}
      {positions.length > ROWS_SHOWN && (
        <FoldButton variant="text" scale="sm" aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>
          {showAll ? t('Show less') : t('Show all (%count%)', { count: positions.length })}
        </FoldButton>
      )}
    </Panel>
  )
}

export default LandPanel
