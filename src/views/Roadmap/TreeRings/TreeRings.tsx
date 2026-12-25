import React, { lazy, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import styled from 'styled-components'
import { Heading, LinkExternal, Text } from '@plantswap/uikit'
import { Scene3DBoundary } from 'components/Scene3D'
import { useTranslation } from 'contexts/Localization'
import useTheme from 'hooks/useTheme'
import formatPartialDate from 'utils/formatPartialDate'
import { growRings } from './ringLayout'
import { PLANNED_STOP, START_STOP, WHOLE_TREE_STOP, getRingStop, getStops } from './ringView'
import type { RecordKind, TreePlan, TreeRecord } from './types'

// three.js and the scene stay out of the page's own chunk.
const TreeRingsScene = lazy(() => import('./TreeRingsScene'))

/** Share of the viewport the trunk takes on a phone, above the text. */
const PHONE_STAGE = 44
const COLUMN_WIDTH = 400

const Root = styled.section`
  position: relative;
  background: ${({ theme }) =>
    theme.isDark
      ? 'linear-gradient(180deg, #2d221f 0%, #183224 100%)'
      : 'linear-gradient(180deg, #ffffff 0%, #d9f2cf 100%)'};
`

/** Sticks to the viewport while the text scrolls: above the text on a phone, behind it on a wide screen. */
const Stage = styled.div`
  position: sticky;
  top: 0;
  z-index: 1;
  height: ${PHONE_STAGE}vh;
  height: ${PHONE_STAGE}svh;
  overflow: hidden;
  background: ${({ theme }) => (theme.isDark ? '#241f1b' : '#eef8e9')};
  border-bottom: 1px solid ${({ theme }) => theme.colors.cardBorder};

  ${({ theme }) => theme.mediaQueries.md} {
    z-index: 0;
    height: 100vh;
    margin-bottom: -100vh;
    background: none;
    border-bottom: 0;
  }
`

const Fade = styled.div<{ $shown: boolean }>`
  position: absolute;
  inset: 0;
  opacity: ${({ $shown }) => ($shown ? 1 : 0)};
  /* Hidden and not only transparent, so nothing in it takes a click too early. */
  visibility: ${({ $shown }) => ($shown ? 'visible' : 'hidden')};
  transition: opacity 0.6s;
`

/** What a visitor does to leave the place where a link took them. */
const MOVING_ON = ['wheel', 'touchmove', 'keydown', 'pointerdown']

const sceneBoxStyle: React.CSSProperties = { position: 'absolute', inset: 0 }

const YearSign = styled.span`
  position: absolute;
  top: 0;
  left: 0;
  visibility: hidden;
  padding: 1px 8px;
  border-radius: 8px;
  background: rgba(38, 22, 12, 0.78);
  color: #ffffff;
  font-size: 11px;
  font-weight: 600;
  line-height: 1.3;
  pointer-events: none;

  ${({ theme }) => theme.mediaQueries.md} {
    font-size: 13px;
  }
`

const MarkButton = styled.button`
  position: absolute;
  top: 0;
  left: 0;
  width: 36px;
  height: 36px;
  /* Shown once the scene has placed it over its mark. */
  visibility: hidden;
  padding: 0;
  border: 2px solid transparent;
  border-radius: 50%;
  background: none;
  font-family: inherit;
  cursor: pointer;

  span {
    position: absolute;
    bottom: calc(100% + 4px);
    left: 50%;
    display: -webkit-box;
    width: max-content;
    max-width: 220px;
    padding: 4px 10px;
    border: 1px solid ${({ theme }) => theme.colors.cardBorder};
    border-radius: 12px;
    background: ${({ theme }) => theme.card.background};
    color: ${({ theme }) => theme.colors.text};
    font-size: 13px;
    font-weight: 600;
    line-height: 1.3;
    text-align: left;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    transform: translateX(-50%);
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.2s;
  }

  &:hover,
  &[data-active='true'] {
    z-index: 1;
    border-color: #ffffff;

    span {
      opacity: 1;
    }
  }
`

const Layout = styled.div`
  position: relative;
  max-width: 1200px;
  margin: 0 auto;
  padding: 24px 16px;
  /* The column covers a part of the trunk only. The marks beside it take clicks. */
  pointer-events: none;

  ${({ theme }) => theme.mediaQueries.md} {
    padding: 96px 24px;
  }
`

const Column = styled.div`
  pointer-events: auto;

  ${({ theme }) => theme.mediaQueries.md} {
    width: ${COLUMN_WIDTH}px;
  }

  ol {
    list-style: none;
    margin: 0;
    padding: 0;
  }
`

/** One place where the camera stops. */
const Stop = styled.div`
  margin-bottom: 24px;
  padding: 16px 20px;
  border: 1px solid ${({ theme }) => theme.colors.cardBorder};
  border-left-width: 4px;
  border-radius: 16px;
  background: ${({ theme }) => theme.card.background};
  outline: none;
  /*
   * Links and marks bring a stop to where the camera reads it. A little lower
   * even, as the menu slides away on the way down and takes the page up with it.
   */
  scroll-margin-top: calc(${PHONE_STAGE}vh + 15vh);
  transition: border-color 0.2s;

  &[data-active='true'] {
    border-color: ${({ theme }) => theme.colors.primary};
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.secondary};
    outline-offset: 2px;
  }

  ${({ theme }) => theme.mediaQueries.md} {
    margin-bottom: 48px;
    scroll-margin-top: calc(50vh + 8px);
  }
`

/** Room below the last stop for it to reach the middle of the screen. */
const LastStop = styled(Stop)`
  margin-bottom: 20vh;

  ${({ theme }) => theme.mediaQueries.md} {
    margin: 40vh 0;
  }
`

const YearLinks = styled.nav`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 16px;

  a {
    min-width: 44px;
    padding: 6px 12px;
    border: 1px solid ${({ theme }) => theme.colors.inputSecondary};
    border-radius: 12px;
    color: ${({ theme }) => theme.colors.text};
    font-weight: 600;
    text-align: center;
  }

  a:hover,
  a:focus-visible {
    border-color: ${({ theme }) => theme.colors.primary};
  }
`

/** The usual link green misses AA contrast on the dark cards. */
const RecordLink = styled(LinkExternal)`
  margin-top: 8px;
  color: ${({ theme }) => theme.colors.primaryText};
`

type EntryKind = RecordKind | 'plan'

/** The same colours as the marks on the trunk. The word next to it says the same. */
const SWATCHES: Record<EntryKind, string> = {
  milestone: 'radial-gradient(circle, #f0b93a 30%, #f3b6cf 34%)',
  donation: '#47b85b',
  burn: 'radial-gradient(circle, #ffc35a 15%, #f0450c 50%, #2b1710 75%)',
  plan: '#9ccf7a',
}

const Kind = styled.span<{ $kind: EntryKind }>`
  &::before {
    content: '';
    display: inline-block;
    width: 12px;
    height: 12px;
    margin-right: 8px;
    border-radius: 50%;
    background: ${({ $kind }) => SWATCHES[$kind]};
    vertical-align: -1px;
  }
`

export interface TreeRingsProps {
  /** Everything that happened, in any order. Each record is a mark on the ring of its year. */
  records: TreeRecord[]
  /** What is still to come. Each plan is a plate of the bark that is still forming. */
  plans: TreePlan[]
  /** The last ring, even when it has no records yet. */
  currentYear: number
  /** Why some records are missing, when they are. Years without records are then unknown instead of empty. */
  missingNote?: string
}

/**
 * A timeline as the cut of a tree: one ring per year, planned work as the
 * bark. The text is the page and scrolls natively. The trunk only follows it,
 * and everything it shows is in the text.
 *
 * It knows nothing about what it shows, so new content only needs new data.
 * Render it only where 3D may run (`use3DCapability`) and motion is welcome:
 * elsewhere a plain list says the same in less room.
 */
const TreeRings: React.FC<TreeRingsProps> = ({ records, plans, currentYear, missingNote }) => {
  const { t } = useTranslation()
  const { isDark } = useTheme()
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [activeStop, setActiveStop] = useState(START_STOP)

  const complete = !missingNote
  const rings = useMemo(() => growRings(records, currentYear, complete), [records, currentYear, complete])
  const stops = useMemo(() => getStops(rings, plans), [rings, plans])

  const stage = useRef<HTMLDivElement>(null)
  const column = useRef<HTMLDivElement>(null)
  const stopElements = useRef(new Map<string, HTMLElement>())
  const signs = useRef(new Map<string, HTMLElement>())

  // Records that arrive late push the years down, away from a visitor who followed a link to one of
  // them. Bring that year back, unless they have moved on. Input tells, and not the scroll position:
  // the browser changes that too, to make up for what was added.
  const movedOn = useRef(false)
  useEffect(() => {
    const onInput = () => {
      movedOn.current = true
    }
    MOVING_ON.forEach((type) => window.addEventListener(type, onInput, { once: true, passive: true }))
    return () => MOVING_ON.forEach((type) => window.removeEventListener(type, onInput))
  }, [])
  useLayoutEffect(() => {
    if (!movedOn.current) stopElements.current.get(window.location.hash.slice(1))?.scrollIntoView()
  }, [stops])

  const onReady = useCallback(() => setReady(true), [])
  const onFail = useCallback(() => setFailed(true), [])

  // On a phone the text starts under the trunk, so there is nothing to move out from under.
  const getCover = useCallback(() => {
    const [text, box] = [column.current?.getBoundingClientRect(), stage.current?.getBoundingClientRect()]
    return text && box && text.right < box.width * 0.75 ? text.right : 0
  }, [])
  const getFocus = useCallback(() => {
    const top = getCover() ? 0 : Math.min(stage.current?.getBoundingClientRect().bottom ?? 0, window.innerHeight)
    return top + (window.innerHeight - top) * (top ? 0.3 : 0.5)
  }, [getCover])

  const keepIn = (elements: React.RefObject<Map<string, HTMLElement>>, id: string) => (element: HTMLElement | null) => {
    if (element) elements.current.set(id, element)
    else elements.current.delete(id)
  }
  const stopProps = (id: string) => ({ ref: keepIn(stopElements, id), 'data-active': ready && activeStop === id })

  /** Opens the entry of a mark: the text scrolls there, and the trunk follows. */
  const open = (id: string) => {
    const element = stopElements.current.get(id)
    element?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    element?.focus({ preventScroll: true })
  }

  const kindLabels: Record<EntryKind, string> = {
    milestone: t('Milestone'),
    donation: t('Donation'),
    burn: t('Burn'),
    plan: t('Planned'),
  }

  const renderSign = (id: string, text: string) => (
    // The entry in the text says the same and is easier to reach, so this shortcut is for pointers only.
    <MarkButton
      key={id}
      type="button"
      tabIndex={-1}
      ref={keepIn(signs, id)}
      data-active={activeStop === id}
      onClick={() => open(id)}
    >
      <span>{text}</span>
    </MarkButton>
  )

  return (
    <Root>
      <Stage ref={stage} aria-hidden="true">
        {!failed && (
          <Fade $shown={ready}>
            <Scene3DBoundary fallback={null} onFail={onFail} style={sceneBoxStyle}>
              <TreeRingsScene
                rings={rings}
                plans={plans}
                stops={stops}
                isDark={isDark}
                stopElements={stopElements}
                signs={signs}
                getFocus={getFocus}
                getCover={getCover}
                onStop={setActiveStop}
                onReady={onReady}
              />
            </Scene3DBoundary>
            {rings.map(({ year }) => (
              <YearSign key={year} ref={keepIn(signs, getRingStop(year))}>
                {year}
              </YearSign>
            ))}
            {rings.flatMap(({ marks }) => marks.map(({ record }) => renderSign(record.id, record.text)))}
            {plans.map(({ id, text }) => renderSign(id, text))}
          </Fade>
        )}
      </Stage>

      <Layout>
        <Column ref={column}>
          <Stop {...stopProps(START_STOP)}>
            <Heading as="h2" size="lg" mb="8px">
              {t('Shipped')}
            </Heading>
            <Text>
              {t(
                'Each ring of this tree is one year. The more was recorded in a year, the wider its ring. A year with nothing recorded is a thin ring.',
              )}
            </Text>
            {missingNote && (
              <Text role="status" bold mt="8px">
                {missingNote}
              </Text>
            )}
            <YearLinks aria-label={t('Jump to a year')}>
              {rings.map(({ year }) => (
                <a key={year} href={`#${getRingStop(year)}`}>
                  {year}
                </a>
              ))}
              <a href={`#${PLANNED_STOP}`}>{t('Up next')}</a>
            </YearLinks>
          </Stop>

          {rings.map(({ year, status, marks }) => (
            <section key={year} aria-labelledby={`${getRingStop(year)}-title`}>
              <Stop id={getRingStop(year)} {...stopProps(getRingStop(year))}>
                <Heading as="h3" size="lg" id={`${getRingStop(year)}-title`}>
                  {year}
                </Heading>
                <Text color="textSubtle">
                  {status === 'recorded' &&
                    (complete
                      ? t('Records this year: %count%', { count: marks.length })
                      : t('Records this year: at least %count%', { count: marks.length }))}
                  {status === 'empty' && t('Nothing was recorded this year.')}
                  {status === 'unknown' &&
                    t('Some records are missing, so it is not known whether anything happened this year.')}
                </Text>
              </Stop>
              {marks.length > 0 && (
                <ol>
                  {marks.map(({ record: { id, kind, date, text, link } }) => (
                    <Stop as="li" key={id} tabIndex={-1} {...stopProps(id)}>
                      <Text color="textSubtle" small mb="4px">
                        <Kind $kind={kind}>{kindLabels[kind]}</Kind> ·{' '}
                        <time dateTime={date}>{formatPartialDate(date)}</time>
                      </Text>
                      <Text>{text}</Text>
                      {link && <RecordLink href={link.href}>{link.label}</RecordLink>}
                    </Stop>
                  ))}
                </ol>
              )}
            </section>
          ))}

          <Stop id={PLANNED_STOP} {...stopProps(PLANNED_STOP)}>
            <Heading as="h2" size="lg" mb="8px">
              {t('Up next')}
            </Heading>
            <Text>{t('Planned work has no date yet. It is the bark, still forming around the last ring.')}</Text>
          </Stop>
          <ol>
            {plans.map(({ id, text }) => (
              <Stop as="li" key={id} tabIndex={-1} {...stopProps(id)}>
                <Text color="textSubtle" small mb="4px">
                  <Kind $kind="plan">{kindLabels.plan}</Kind>
                </Text>
                <Text>{text}</Text>
              </Stop>
            ))}
          </ol>

          <LastStop {...stopProps(WHOLE_TREE_STOP)}>
            <Text>{t('That is the whole tree so far. A new ring starts every January.')}</Text>
          </LastStop>
        </Column>
      </Layout>
    </Root>
  )
}

export default TreeRings
