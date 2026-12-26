import React from 'react'
import styled, { css, keyframes } from 'styled-components'
import {
  LEFT_LEAF,
  LOGO_COLORS,
  LOGO_LINES,
  LOGO_LINE_WIDTH,
  LOGO_SIZE,
  RIGHT_LEAF,
  toSvgPath,
  toSvgShape,
} from './logoGeometry'

const draw = keyframes`
  from {
    stroke-dashoffset: 1;
  }
  to {
    stroke-dashoffset: 0;
  }
`

const fill = keyframes`
  from {
    opacity: 0;
    transform: scale(0.6);
  }
  to {
    opacity: 1;
    transform: none;
  }
`

/** Only where the browser ties an animation to the scroll by itself. Everywhere else the mark is simply there. */
const Svg = styled.svg<{ $grows: boolean }>`
  display: block;
  overflow: visible;

  ${({ $grows }) =>
    $grows &&
    css`
      @supports (animation-timeline: view()) {
        @media (prefers-reduced-motion: no-preference) {
          view-timeline: --logo-mark block;

          path[data-line] {
            stroke-dasharray: 1;
            animation: ${draw} linear both;
            animation-timeline: --logo-mark;
            animation-range: entry 40% cover 48%;
          }

          g[data-leaf] {
            transform-box: fill-box;
            animation: ${fill} linear both;
            animation-timeline: --logo-mark;
            animation-range: cover 28% cover 52%;
          }
        }
      }
    `}
`

/** Leaves unfold from their foot. */
const LEAVES = [
  { id: 'left', leaf: LEFT_LEAF, origin: '100% 100%' },
  { id: 'right', leaf: RIGHT_LEAF, origin: '0% 100%' },
]

interface LogoMarkProps {
  size: number | string
  /** Draws itself while it scrolls into view. */
  grows?: boolean
  className?: string
}

/** The PlantSwap mark. Decorative: whatever is beside it says the name. */
const LogoMark: React.FC<LogoMarkProps> = ({ size, grows = false, className }) => (
  <Svg
    $grows={grows}
    className={className}
    viewBox={`0 0 ${LOGO_SIZE} ${LOGO_SIZE}`}
    width={size}
    height={size}
    aria-hidden="true"
    focusable="false"
  >
    {LEAVES.map(({ id, leaf, origin }) => (
      <g key={id} data-leaf={id} style={{ transformOrigin: origin }}>
        <path d={toSvgShape(leaf.light, leaf.middle)} fill={LOGO_COLORS.light} />
        <path d={toSvgShape(leaf.dark, leaf.middle)} fill={LOGO_COLORS.dark} />
      </g>
    ))}
    <g fill="none" stroke={LOGO_COLORS.line} strokeWidth={LOGO_LINE_WIDTH} strokeLinejoin="round">
      {LOGO_LINES.map((path) => (
        <path key={toSvgPath(path)} data-line d={toSvgPath(path)} pathLength={1} />
      ))}
    </g>
  </Svg>
)

export default LogoMark
