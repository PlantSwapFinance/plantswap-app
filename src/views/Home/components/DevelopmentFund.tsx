import React from 'react'
import styled from 'styled-components'
import { Link as RouterLink } from 'react-router-dom'
import { Heading, Link, Text } from '@plantswap/uikit'
import { DEVELOPMENT_FUND_SPLIT } from 'config/constants/fundWallets'
import { useTranslation } from 'contexts/Localization'
import { JOURNEY_LINK_CLASS, JOURNEY_SIZED, JourneyScrim } from '../scene/journeyStyles'
import { reveal } from './reveal'

const Words = styled(JourneyScrim)`
  ${reveal}
  max-width: 640px;

  /* Leaves the right half of the page to the scene. */
  ${JOURNEY_SIZED} {
    width: 44%;
    max-width: 520px;
  }
`

const Split = styled.ul`
  list-style: none;
  margin: 24px 0;
  padding: 0;
`

/** As wide as its share, so the split can be seen and not only read. */
const Share = styled.li<{ $share: number; $color: string }>`
  position: relative;
  display: flex;
  align-items: baseline;
  gap: 16px;
  padding: 8px 0 14px;

  &::after {
    content: '';
    position: absolute;
    left: 0;
    bottom: 4px;
    width: ${({ $share }) => $share}%;
    height: 6px;
    border-radius: 3px;
    background: ${({ $color }) => $color};
  }
`

const Percent = styled.span`
  min-width: 84px;
  font-size: 40px;
  line-height: 1.1;
  font-weight: 600;
  color: ${({ theme }) => theme.colors.text};
`

const SHARES = [
  { id: 'trees', text: 'plants trees', color: '#47b85b' },
  { id: 'burn', text: 'is burned, to lower the total supply', color: '#8d9a92' },
  { id: 'treasury', text: 'stays in the treasury for operating expenses', color: '#e0a92e' },
] as const

const BASIS_POINTS_PER_PERCENT = 100

const DevelopmentFund: React.FC = () => {
  const { t } = useTranslation()
  return (
    <Words>
      <Heading as="h2" scale="xl" color="secondary" mb="24px">
        {t('Where the Development Fund goes')}
      </Heading>
      <Text>{t('The fund fills with new PLANT and deposit fees, and is split three ways.')}</Text>
      <Split>
        {SHARES.map(({ id, text, color }) => {
          const share = DEVELOPMENT_FUND_SPLIT[id] / BASIS_POINTS_PER_PERCENT
          return (
            <Share key={id} $share={share} $color={color}>
              <Percent>{share}%</Percent>
              <Text as="span">{t(text)}</Text>
            </Share>
          )
        })}
      </Split>
      <Text mb="16px">
        {t(
          'PLANT holders vote on Snapshot on which causes to support, what goals to focus on, and how the economic incentives are set.',
        )}
      </Text>
      <Link className={JOURNEY_LINK_CLASS} as={RouterLink} to="/vote">
        {t('Vote on proposals')}
      </Link>
    </Words>
  )
}

export default DevelopmentFund
