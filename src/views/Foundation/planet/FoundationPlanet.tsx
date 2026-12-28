import React, { lazy, useRef, useState } from 'react'
import styled from 'styled-components'
import { Box, Button, CloseIcon, Flex, IconButton, LinkExternal, Text } from '@plantswap/uikit'
import { Link as RouterLink } from 'react-router-dom'
import donations from 'config/constants/donations'
import { useTranslation } from 'contexts/Localization'
import useTheme from 'hooks/useTheme'
import { Scene3DBoundary } from 'components/Scene3D'
import { getPlanetData } from './donationPatches'

// three.js and the scene stay out of the page's own chunk.
const PlanetScene = lazy(() => import('./PlanetScene'))

const { donations: donationsByDate, facetCounts, totalUsd, scale } = getPlanetData(donations)

const formatUsd = (amount: number) =>
  amount.toLocaleString(undefined, {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })

const formatDate = (date: string, locale: string) =>
  new Date(date).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

const Wrapper = styled.div`
  width: 100%;
  max-width: 440px;
  margin: 0 auto;
`

const Stage = styled.div`
  position: relative;
  width: 100%;
  max-width: 300px;
  aspect-ratio: 1;
  margin: 0 auto;

  ${({ theme }) => theme.mediaQueries.md} {
    max-width: 400px;
  }

  /* A soft glow behind the planet, so it stands out from both themes. */
  &::before {
    content: '';
    position: absolute;
    inset: 0;
    background: radial-gradient(
      circle,
      ${({ theme }) => (theme.isDark ? 'rgba(255, 214, 150, 0.35)' : 'rgba(255, 255, 255, 0.95)')} 55%,
      transparent 70%
    );
  }
`

const sceneBoxStyle: React.CSSProperties = { position: 'absolute', inset: 0 }

const LabelLayer = styled.div`
  position: absolute;
  inset: 0;
  /* Lets the pointer through to the planet everywhere but on the labels. */
  pointer-events: none;
`

/** Dark enough for white text in both themes. */
const SELECTED_COLOR = '#2a6f36'

const PatchLabel = styled.button`
  position: absolute;
  top: 0;
  left: 0;
  /* Shown once the scene has placed it over its patch. */
  visibility: hidden;
  opacity: 0;
  padding: 4px 10px;
  border: 1px solid ${({ theme }) => theme.colors.cardBorder};
  border-radius: 12px;
  background: ${({ theme }) => theme.card.background};
  color: ${({ theme }) => theme.colors.text};
  box-shadow: 0px 2px 8px rgba(25, 19, 38, 0.18);
  font-family: inherit;
  font-size: 14px;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  transition: opacity 0.2s;

  /* Points at the patch. */
  &::after {
    content: '';
    position: absolute;
    top: 100%;
    left: 50%;
    border: 6px solid transparent;
    border-top-color: ${({ theme }) => theme.card.background};
    transform: translateX(-50%);
  }

  &[data-facing='true'],
  &:focus-visible {
    z-index: 1;
    opacity: 1;
    pointer-events: auto;
  }

  &[aria-pressed='true'] {
    border-color: ${SELECTED_COLOR};
    background: ${SELECTED_COLOR};
    color: #ffffff;

    &::after {
      border-top-color: ${SELECTED_COLOR};
    }
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.secondary};
    outline-offset: 2px;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`

const InfoCard = styled(Box)`
  position: relative;
  padding: 16px;
  border: 1px solid ${({ theme }) => theme.colors.cardBorder};
  border-radius: 16px;
  background: ${({ theme }) => theme.card.background};
`

/** Room for either content, so selecting a patch does not move the page. */
const CardContent = styled.div`
  min-height: 144px;
`

const Details = styled.dl`
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 4px 16px;
  margin-bottom: 12px;

  dd {
    margin: 0;
  }
`

const Swatch = styled.span<{ $color: string }>`
  display: inline-block;
  width: 12px;
  height: 11px;
  margin-right: 6px;
  background: ${({ $color }) => $color};
  clip-path: polygon(50% 0, 100% 100%, 0 100%);
`

export interface FoundationPlanetProps {
  /** Stands in while the scene loads. */
  fallback: React.ReactNode
  /** Called when the scene cannot run after all, so the page can show the image alone. */
  onUnavailable: () => void
}

/**
 * A planet that is bare but for one green patch per donation. This file holds
 * the text, the labels and the selection, and no three.js.
 */
const FoundationPlanet: React.FC<FoundationPlanetProps> = ({ fallback, onUnavailable }) => {
  const { t, currentLanguage } = useTranslation()
  const { theme } = useTheme()
  const [selected, setSelected] = useState<number | null>(null)
  const labels = useRef(new Map<number, HTMLElement>())
  const turnTo = useRef<((index: number) => void) | null>(null)
  const transactionLink = useRef<HTMLDivElement>(null)

  const donation = selected === null ? null : donationsByDate[selected]

  const select = (index: number, fromKeyboard: boolean) => {
    setSelected(index)
    turnTo.current?.(index)
    // The link comes after the other labels in the tab order: bring keyboard users straight to it.
    if (fromKeyboard) {
      requestAnimationFrame(() => transactionLink.current?.querySelector('a')?.focus())
    }
  }

  const close = () => {
    if (selected !== null) labels.current.get(selected)?.focus({ preventScroll: true })
    setSelected(null)
  }

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape' && selected !== null) close()
  }

  return (
    <Wrapper role="group" aria-label={t('Planet of donations')} onKeyDown={handleKeyDown}>
      <Stage>
        <Scene3DBoundary style={sceneBoxStyle} fallback={fallback} onFail={onUnavailable}>
          <PlanetScene
            facetCounts={facetCounts}
            selected={selected}
            onSelect={setSelected}
            labels={labels}
            turnTo={turnTo}
          />
        </Scene3DBoundary>
        <LabelLayer>
          {donationsByDate.map(({ txUrl, amountUsd, recipient, date }, index) => (
            <PatchLabel
              key={txUrl}
              ref={(element) => {
                if (element) labels.current.set(index, element)
                else labels.current.delete(index)
              }}
              type="button"
              aria-label={t('%amount% to %recipient%, %date%', {
                amount: formatUsd(amountUsd),
                recipient,
                date: formatDate(date, currentLanguage.locale),
              })}
              aria-pressed={selected === index}
              // A click made with Enter or Space has no click count.
              onClick={(event) => select(index, event.detail === 0)}
              onFocus={() => turnTo.current?.(index)}
            >
              {formatUsd(amountUsd)}
            </PatchLabel>
          ))}
        </LabelLayer>
      </Stage>

      <Text fontSize="12px" color="text" textAlign="center" mb="12px">
        {t('Drag to spin. Select a green patch to see its donation.')}
      </Text>

      <InfoCard>
        <CardContent aria-live="polite">
          {donation ? (
            <>
              <Flex justifyContent="space-between" alignItems="center" mb="8px">
                <Text bold>
                  {t('Donation %number% of %total%', { number: selected! + 1, total: donationsByDate.length })}
                </Text>
                <IconButton
                  variant="text"
                  scale="xs"
                  aria-label={t('Close')}
                  onClick={close}
                  style={{ marginRight: '-14px' }}
                >
                  <CloseIcon color="text" />
                </IconButton>
              </Flex>
              <Details>
                <Text as="dt" fontSize="14px" color="textSubtle">
                  {t('Date')}
                </Text>
                <Text as="dd" fontSize="14px">
                  <time dateTime={donation.date}>{formatDate(donation.date, currentLanguage.locale)}</time>
                </Text>
                <Text as="dt" fontSize="14px" color="textSubtle">
                  {t('Recipient')}
                </Text>
                <Text as="dd" fontSize="14px">
                  {donation.recipient}
                </Text>
                <Text as="dt" fontSize="14px" color="textSubtle">
                  {t('Amount')}
                </Text>
                <Text as="dd" fontSize="14px">
                  {formatUsd(donation.amountUsd)}
                </Text>
              </Details>
              <div ref={transactionLink}>
                <LinkExternal href={donation.txUrl} color={theme.isDark ? 'text' : 'primary'}>
                  {t('View the transaction on %chain%', { chain: donation.chain })}
                </LinkExternal>
              </div>
            </>
          ) : (
            <>
              <Text bold mb="4px">
                {t('%count% donations, %total% in total', {
                  count: donationsByDate.length,
                  total: formatUsd(totalUsd),
                })}
              </Text>
              <Text fontSize="14px" mb="12px">
                {t(
                  'The rest of the land is still bare. It turns green when the Development Fund donates again: add to the fund, or propose a non-profit.',
                )}
              </Text>
              <Flex flexWrap="wrap" style={{ gap: '8px' }}>
                <Button as={RouterLink} to="/foundation/donate" scale="sm">
                  {t('Donate')}
                </Button>
                <Button as={RouterLink} to="/foundation/proposal/create" scale="sm" variant="secondary">
                  {t('Propose a non-profit')}
                </Button>
              </Flex>
            </>
          )}
        </CardContent>
        <Box mt="12px" pt="12px" style={{ borderTop: '1px solid rgba(128, 128, 128, 0.3)' }}>
          <Text fontSize="12px" color="textSubtle">
            <Swatch $color="#47b85b" aria-hidden="true" />
            {t(
              'Each green facet of ground is %facet% donated (rounded, at least one per donation). The trees are decoration, not a count of trees planted.',
              {
                facet: formatUsd(scale.facetUsd),
              },
            )}
          </Text>
          <Text fontSize="12px" color="textSubtle">
            <Swatch $color="#c79a6b" aria-hidden="true" />
            {t(
              'All the land in green would be %land%. This is not a map: patches are placed in order of date, not where a project is.',
              {
                land: formatUsd(scale.landUsd),
              },
            )}
          </Text>
        </Box>
      </InfoCard>
    </Wrapper>
  )
}

export default FoundationPlanet
