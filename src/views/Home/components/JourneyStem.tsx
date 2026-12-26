import React, { useEffect, useRef, useState } from 'react'
import styled from 'styled-components'
import { LEFT_LEAF, LOGO_COLORS, RIGHT_LEAF, toSvgShape } from 'components/Brand/logoGeometry'
import { useTranslation } from 'contexts/Localization'
import { JOURNEY_ON } from '../scene/journeyStyles'
import type { SectionRefs } from '../scene/useScrollProgress'

const HEIGHT = 300
const WIDTH = 64
/** From the ground up to the tip. */
const STEM = `M32 ${HEIGHT}C36 ${HEIGHT * 0.78} 26 ${HEIGHT * 0.62} 32 ${HEIGHT * 0.45}S36 ${HEIGHT * 0.16} 31 8`

/** As tall as the journey, so what is inside can stick to the middle of the screen all the way. */
const Track = styled.div`
  display: none;

  ${({ theme }) => theme.mediaQueries.xl} {
    ${JOURNEY_ON} {
      display: block;
      position: absolute;
      inset: 0 12px 0 auto;
      z-index: 3;
      pointer-events: none;
    }
  }
`

const Stem = styled.nav`
  position: sticky;
  top: calc(50vh - ${HEIGHT / 2}px);
  width: ${WIDTH}px;
  height: ${HEIGHT}px;
  pointer-events: auto;

  svg {
    position: absolute;
    inset: 0;
    overflow: visible;
  }

  ol {
    list-style: none;
    margin: 0;
    padding: 0;
  }
`

const LeafLink = styled.a<{ $side: 'left' | 'right'; $grown: boolean }>`
  position: absolute;
  width: 44px;
  height: 44px;
  ${({ $side }) => ($side === 'left' ? 'left: -8px;' : 'left: 28px;')}
  border-radius: 12px;

  svg {
    inset: 8px;
    width: 28px;
    height: 28px;
    transform-origin: ${({ $side }) => ($side === 'left' ? '100% 100%' : '0% 100%')};
    transform: scale(${({ $grown }) => ($grown ? 1 : 0.45)});
    filter: ${({ $grown }) => ($grown ? 'none' : 'saturate(0.35)')};
    transition:
      transform 420ms cubic-bezier(0.2, 1.3, 0.4, 1),
      filter 300ms;
  }

  span {
    position: absolute;
    right: calc(100% + 8px);
    top: 50%;
    padding: 4px 12px;
    border-radius: 12px;
    white-space: nowrap;
    font-size: 14px;
    color: ${({ theme }) => theme.colors.text};
    background: ${({ theme }) => theme.colors.background};
    opacity: 0;
    transform: translate(8px, -50%);
    transition:
      opacity 160ms,
      transform 160ms;
    pointer-events: none;
  }

  &:hover span,
  &:focus-visible span {
    opacity: 1;
    transform: translate(0, -50%);
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.primary};
  }
`

const LEAVES = {
  left: { d: LEFT_LEAF, box: '14 39 200 194' },
  right: { d: RIGHT_LEAF, box: '262 129 200 194' },
}

export interface StemStop {
  id: string
  label: string
}

interface JourneyStemProps {
  sections: SectionRefs
  /** One per section, top to bottom. */
  stops: StemStop[]
}

/**
 * The way down the page as a stem that grows with the scroll, with a leaf of
 * the logo for each section. The leaves are links to the sections.
 */
const JourneyStem: React.FC<JourneyStemProps> = ({ sections, stops }) => {
  const { t } = useTranslation()
  const stem = useRef<SVGPathElement>(null)
  const [current, setCurrent] = useState(0)

  useEffect(() => {
    let frame = 0
    const measure = () => {
      frame = 0
      const middle = window.innerHeight / 2
      // Whole sections that have passed the middle of the screen, and the share of the one that is there.
      let passed = 0
      sections.forEach((section, i) => {
        const box = section.current?.getBoundingClientRect()
        if (box && box.top <= middle) passed = i + Math.min((middle - box.top) / Math.max(box.height, 1), 1)
      })
      setCurrent(Math.min(Math.floor(passed), sections.length - 1))
      stem.current?.style.setProperty('stroke-dashoffset', String(1 - (passed + 0.35) / (sections.length + 0.35)))
    }
    const onScroll = () => {
      frame ||= window.requestAnimationFrame(measure)
    }
    measure()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [sections])

  const goTo = (event: React.MouseEvent, index: number) => {
    const section = sections[index].current
    if (!section) return
    event.preventDefault()
    section.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <Track>
      <Stem aria-label={t('On this page')}>
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} width={WIDTH} height={HEIGHT} aria-hidden="true" fill="none">
          <path d={STEM} stroke={LOGO_COLORS.line} strokeWidth={3} strokeLinecap="round" opacity={0.18} />
          <path
            ref={stem}
            d={STEM}
            stroke={LOGO_COLORS.dark}
            strokeWidth={4}
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray={1}
          />
        </svg>
        <ol>
          {stops.map(({ id, label }, i) => {
            const side = i % 2 === 0 ? 'left' : 'right'
            const { d: leaf, box } = LEAVES[side]
            return (
              <li key={id}>
                <LeafLink
                  href={`#${id}`}
                  $side={side}
                  $grown={i <= current}
                  aria-current={i === current ? 'true' : undefined}
                  onClick={(event) => goTo(event, i)}
                  style={{ top: HEIGHT * (0.8 - (i / (stops.length - 1)) * 0.82) }}
                >
                  <svg viewBox={box} aria-hidden="true">
                    <path d={toSvgShape(leaf.light, leaf.middle)} fill={LOGO_COLORS.light} />
                    <path d={toSvgShape(leaf.dark, leaf.middle)} fill={LOGO_COLORS.dark} />
                    <path
                      d={toSvgShape(leaf.light, leaf.dark)}
                      fill="none"
                      stroke={LOGO_COLORS.line}
                      strokeWidth={12}
                      strokeLinejoin="round"
                    />
                  </svg>
                  <span>{label}</span>
                </LeafLink>
              </li>
            )
          })}
        </ol>
      </Stem>
    </Track>
  )
}

export default JourneyStem
