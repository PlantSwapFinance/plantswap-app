import {
  PLOT_RADIUS,
  PLOT_SPACING,
  ROW_SPACING,
  SIZE_THRESHOLDS_USD,
  getFarmLayout,
  getTowerSize,
} from 'components/FarmView/layout'

const ids = (count: number) => Array.from({ length: count }, (_, i) => i + 1)

describe('getFarmLayout', () => {
  it('gives every garden its own plot, in the order of the ids', () => {
    const given = [8, 1, 5, 3, 2]
    const { plots } = getFarmLayout(given)

    expect(plots.map((plot) => plot.id)).toEqual(given)
    expect(new Set(plots.map((plot) => `${plot.x}:${plot.z}`)).size).toBe(given.length)
  })

  it('keeps a garden on its plot when the list is sorted differently', () => {
    const byId = (list: number[]) => new Map(getFarmLayout(list).plots.map((plot) => [plot.id, plot]))
    const a = byId([1, 2, 3, 4])
    const b = byId([4, 2, 1, 3])

    ;[1, 2, 3, 4].forEach((id) => expect(b.get(id)).toEqual(a.get(id)))
  })

  it('never lets two plots overlap', () => {
    ;[2, 5, 6, 7, 12, 30].forEach((count) => {
      const { plots } = getFarmLayout(ids(count))
      plots.forEach((a, i) =>
        plots.slice(i + 1).forEach((b) => {
          expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(PLOT_RADIUS * 2)
        }),
      )
    })
  })

  it('puts a few gardens in one row, centred', () => {
    const { plots, rows } = getFarmLayout(ids(3))

    expect(rows).toBe(1)
    expect(plots.map(({ x }) => x)).toEqual([-PLOT_SPACING, 0, PLOT_SPACING])
  })

  it('shows every row through the gaps of the row before it', () => {
    ;[6, 7, 8, 13, 30].forEach((count) => {
      const { plots, rows } = getFarmLayout(ids(count))
      const byRow = Array.from({ length: rows }, (_, row) =>
        plots.filter(({ z }) => Math.abs(z - (plots[0].z - row * ROW_SPACING)) < 0.01),
      )

      expect(rows).toBeGreaterThan(1)
      byRow.slice(1).forEach((row, i) => {
        const offset = Math.abs(row[0].x - byRow[i][0].x) % PLOT_SPACING
        expect(offset).toBeCloseTo(PLOT_SPACING / 2)
      })
    })
  })

  it('keeps the plots within the width shown, and the landmark and the sign behind them', () => {
    ;[0, 1, 2, 7, 30].forEach((count) => {
      const { plots, halfWidth, landmark, billboard } = getFarmLayout(ids(count))

      plots.forEach(({ x, z }) => {
        expect(Math.abs(x) + PLOT_RADIUS).toBeLessThanOrEqual(halfWidth)
        expect(landmark.z).toBeLessThan(z - PLOT_RADIUS)
        expect(billboard.z).toBeLessThan(z - PLOT_RADIUS)
      })
      expect(Math.abs(landmark.x)).toBeLessThan(halfWidth)
      expect(Math.abs(billboard.x)).toBeLessThan(halfWidth)
    })
  })
})

describe('getTowerSize', () => {
  it('buckets the value staked into three sizes', () => {
    expect(getTowerSize(0)).toBe(0)
    expect(getTowerSize(SIZE_THRESHOLDS_USD[0] - 1)).toBe(0)
    expect(getTowerSize(SIZE_THRESHOLDS_USD[0])).toBe(1)
    expect(getTowerSize(SIZE_THRESHOLDS_USD[1])).toBe(2)
  })
})
