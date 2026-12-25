/**
 * Draws the charts and the diagram used by the documentation pages into public/images/charts.
 *
 * The curves come from src/utils/calculators.ts, the code behind the calculators and the tables, so
 * the pictures cannot disagree with the text. Run `yarn content:charts` after changing either, and
 * commit the result.
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { DEVELOPMENT_FUND_SPLIT } from '../src/config/constants/fundWallets'
import { getImpermanentLoss, getSwapOutcome } from '../src/utils/calculators'

const OUTPUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'images', 'charts')

const WIDTH = 800
const HEIGHT = 440
const PLOT = { left: 72, right: 760, top: 72, bottom: 376 }

const SURFACE = '#f3faf0'
const INK = '#1f3d20'
const INK_SOFT = '#46624a'
const GRID = '#dbe7d8'
const SERIES = '#2e7d32'

const text = (x: number, y: number, content: string, attributes = '') =>
  `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" ${attributes}>${content}</text>`

const svg = (
  title: string,
  body: string[],
) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" width="${WIDTH}" height="${HEIGHT}" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-size="14" fill="${INK_SOFT}">
<title>${title}</title>
<rect width="${WIDTH}" height="${HEIGHT}" fill="${SURFACE}"/>
${text(24, 36, title, `fill="${INK}" font-size="18" font-weight="600"`)}
${body.join('\n')}
</svg>
`

interface Curve {
  title: string
  xLabel: string
  xTicks: [number, string][]
  /** Position of a value on the horizontal axis, from 0 to 1 */
  xPosition: (value: number) => number
  yMax: number
  yStep: number
  /** Values of x along the curve */
  points: number[]
  /** Percentage at x */
  value: (x: number) => number
  /** Points that carry a number, with the side the label goes on */
  labels: [number, 'start' | 'middle' | 'end'][]
}

const drawCurve = ({ title, xLabel, xTicks, xPosition, yMax, yStep, points, value, labels }: Curve) => {
  const toX = (x: number) => PLOT.left + xPosition(x) * (PLOT.right - PLOT.left)
  const toY = (y: number) => PLOT.bottom - (y / yMax) * (PLOT.bottom - PLOT.top)
  const yTicks = Array.from({ length: yMax / yStep + 1 }, (_, index) => index * yStep)
  const line = points.map((x, index) => `${index ? 'L' : 'M'}${toX(x).toFixed(1)} ${toY(value(x)).toFixed(1)}`).join('')
  const offset = { start: 12, middle: 0, end: -12 }

  return svg(title, [
    ...yTicks.map(
      (tick) =>
        `<path d="M${PLOT.left} ${toY(tick)}H${PLOT.right}" stroke="${GRID}"/>${text(
          PLOT.left - 12,
          toY(tick) + 5,
          `${tick}%`,
          'text-anchor="end"',
        )}`,
    ),
    ...xTicks.map(([tick, label]) => text(toX(tick), PLOT.bottom + 24, label, 'text-anchor="middle"')),
    text((PLOT.left + PLOT.right) / 2, HEIGHT - 16, xLabel, 'text-anchor="middle"'),
    `<path d="${line}" fill="none" stroke="${SERIES}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`,
    ...labels.map(([x, anchor]) => {
      const cx = toX(x)
      const cy = toY(value(x))
      return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="5" fill="${SERIES}" stroke="${SURFACE}" stroke-width="2"/>${text(
        cx + offset[anchor],
        cy - 12,
        `${value(x).toFixed(1)}%`,
        `text-anchor="${anchor}" fill="${INK}" font-weight="600"`,
      )}`
    }),
  ])
}

const range = (from: number, to: number, steps: number) =>
  Array.from({ length: steps + 1 }, (_, index) => from + ((to - from) * index) / steps)

// A log axis: a price that doubles and one that halves cost the same, so they sit at the same distance from 1.
const RATIO_LIMIT = 5
const impermanentLoss = drawCurve({
  title: 'Impermanent loss, compared with holding both tokens',
  xLabel: 'Price of one token against the other, compared with the day of the deposit',
  xTicks: [
    [0.25, '¼×'],
    [0.5, '½×'],
    [1, 'no change'],
    [2, '2×'],
    [4, '4×'],
  ],
  xPosition: (ratio) => (Math.log(ratio) / Math.log(RATIO_LIMIT) + 1) / 2,
  yMax: 30,
  yStep: 10,
  points: range(-1, 1, 120).map((exponent) => RATIO_LIMIT ** exponent),
  value: (ratio) => Math.abs(getImpermanentLoss(ratio)) * 100,
  labels: [
    [0.25, 'start'],
    [0.5, 'start'],
    [2, 'end'],
    [4, 'end'],
  ],
})

const priceImpact = drawCurve({
  title: 'Price impact by trade size',
  xLabel: 'Trade, as a share of all the liquidity in the pool',
  xTicks: [0, 5, 10, 15, 20].map((share) => [share, `${share}%`]),
  xPosition: (share) => share / 20,
  yMax: 30,
  yStep: 10,
  points: range(0, 20, 80),
  value: (share) => getSwapOutcome(share, 100, 0).priceImpact * 100,
  labels: [
    [5, 'end'],
    [10, 'end'],
    [20, 'end'],
  ],
})

const box = (x: number, y: number, width: number, height: number, lines: string[], strong = false) => {
  const middle = y + height / 2 - (lines.length - 1) * 9 + 5
  return `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="12" fill="${strong ? SERIES : '#ffffff'}" ${
    strong ? '' : `stroke="${GRID}"`
  }/>${lines
    .map((line, index) =>
      text(
        x + width / 2,
        middle + index * 18,
        line,
        `text-anchor="middle" fill="${strong ? '#ffffff' : INK}" ${index === 0 ? 'font-weight="600"' : ''}`,
      ),
    )
    .join('')}`
}
const arrow = (x1: number, y1: number, x2: number, y2: number) => {
  const bend = (x1 + x2) / 2
  return `<path d="M${x1} ${y1}C${bend} ${y1} ${bend} ${y2} ${x2 - 8} ${y2}" fill="none" stroke="${INK_SOFT}" stroke-width="1.5"/><path d="M${x2 - 9} ${y2 - 5}L${x2} ${y2}L${x2 - 9} ${y2 + 5}Z" fill="${INK_SOFT}"/>`
}

const SOURCES = [
  ['PLANT rewards', '10% extra, newly created'],
  ['Garden deposit fees', '1% in some gardens'],
  ['Vertical gardens', 'half of the reward cut'],
  ['Fixed price sale', '45% of each payment'],
  ['Donations', 'the full amount'],
]
const USES = [
  [`${DEVELOPMENT_FUND_SPLIT.trees / 100}%`, 'Tree planting'],
  [`${DEVELOPMENT_FUND_SPLIT.burn / 100}%`, 'PLANT burns'],
  [`${DEVELOPMENT_FUND_SPLIT.treasury / 100}%`, 'Operating costs'],
]
const FUND = { x: 312, y: 200, width: 176, height: 72 }
const fundMiddle = FUND.y + FUND.height / 2
const fundFlow = svg('Where Development Fund money comes from and goes', [
  ...SOURCES.flatMap((lines, index) => {
    const y = 66 + index * 72
    return [arrow(232, y + 28, FUND.x, fundMiddle), box(24, y, 208, 56, lines)]
  }),
  ...USES.flatMap((lines, index) => {
    const y = 104 + index * 104
    return [arrow(FUND.x + FUND.width, fundMiddle, 592, y + 28), box(592, y, 184, 56, lines)]
  }),
  box(FUND.x, FUND.y, FUND.width, FUND.height, ['Development Fund'], true),
])

const files: Record<string, string> = {
  'impermanent-loss-curve.svg': impermanentLoss,
  'price-impact-curve.svg': priceImpact,
  'development-fund-flow.svg': fundFlow,
}
fs.mkdirSync(OUTPUT, { recursive: true })
Object.entries(files).forEach(([name, content]) => fs.writeFileSync(path.join(OUTPUT, name), content, 'utf8'))
// eslint-disable-next-line no-console
console.log(`[charts] wrote ${Object.keys(files).length} files to ${OUTPUT}`)
