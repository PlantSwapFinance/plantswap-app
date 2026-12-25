import {
  RING_BASE_WIDTH,
  getDateAngle,
  getPoint,
  getRingWidth,
  growRings,
  spreadAngles,
} from 'views/Roadmap/TreeRings/ringLayout'
import {
  PLANNED_STOP,
  START_STOP,
  WHOLE_TREE_STOP,
  getCloseness,
  getNearestAngle,
  getStopProgress,
  getStops,
  getViewAt,
} from 'views/Roadmap/TreeRings/ringView'
import type { TreePlan, TreeRecord } from 'views/Roadmap/TreeRings'
import { getTreePlans, getTreeRecords } from 'views/Roadmap/roadmapTree'
import donations from 'config/constants/donations'
import { ROADMAP_NEXT, ROADMAP_SHIPPED } from 'config/constants/roadmap'
import formatPartialDate from 'utils/formatPartialDate'

const TURN = Math.PI * 2

const record = (id: string, date: string): TreeRecord => ({ id, kind: 'milestone', date, text: id })
const plans: TreePlan[] = ['a', 'b', 'c'].map((id) => ({ id, text: id }))
const t = (key: string, data: Record<string, string | number> = {}) =>
  Object.entries(data).reduce((text, [name, value]) => text.replace(`%${name}%`, String(value)), key)

const burn = {
  id: '1',
  data: {
    txHash: '0xabc',
    logIndex: 1,
    tokenAddress: '0x0',
    amount: '1500000000000000000',
    blockNumber: 1,
    burnedAt: '2022-01-04T10:00:00.000Z',
    source: 'chain',
  },
  createdAt: '',
  updatedAt: '',
}

describe('ring width', () => {
  it('is the thin base for a year with nothing recorded', () => {
    expect(getRingWidth(0)).toBe(RING_BASE_WIDTH)
  })

  it('grows with the square root of the number of records', () => {
    expect(getRingWidth(1)).toBeCloseTo(RING_BASE_WIDTH * 2)
    expect(getRingWidth(4)).toBeCloseTo(RING_BASE_WIDTH * 3)
    expect(getRingWidth(17)).toBeGreaterThan(getRingWidth(16))
  })
})

describe('growRings', () => {
  const records = [record('b', '2021-09'), record('a', '2021-04'), record('c', '2024')]

  it('draws every year up to the current one, thin where nothing was recorded', () => {
    const rings = growRings(records, 2026, true)
    expect(rings.map(({ year }) => year)).toEqual([2021, 2022, 2023, 2024, 2025, 2026])
    expect(rings.map(({ status }) => status)).toEqual(['recorded', 'empty', 'empty', 'recorded', 'empty', 'empty'])
    rings.forEach(({ innerRadius, outerRadius, marks }, i) => {
      expect(outerRadius - innerRadius).toBeCloseTo(getRingWidth(marks.length))
      if (i) expect(innerRadius).toBe(rings[i - 1].outerRadius)
    })
  })

  it('does not call a year empty while a source of records is missing', () => {
    const statuses = growRings(records, 2026, false).map(({ status }) => status)
    expect(statuses).toEqual(['recorded', 'unknown', 'unknown', 'recorded', 'unknown', 'unknown'])
  })

  it('keeps marks on their ring, by date', () => {
    const [ring] = growRings(records, 2026, true)
    expect(ring.marks.map((mark) => mark.record.id)).toEqual(['a', 'b'])
    ring.marks.forEach(({ radius }) => {
      expect(radius).toBeGreaterThan(ring.innerRadius)
      expect(radius).toBeLessThan(ring.outerRadius)
    })
  })

  it('works without any record', () => {
    expect(growRings([], 2026, true)).toHaveLength(1)
  })

  it('leaves room between marks of the same day', () => {
    const sameDay = Array.from({ length: 5 }, (_, i) => record(`r${i}`, '2026-12-15T10:00:00.000Z'))
    const [{ marks }] = growRings(sameDay, 2026, true)
    marks.forEach((mark, i) =>
      marks.slice(i + 1).forEach((other) => {
        const [a, b] = [getPoint(mark.radius, mark.angle), getPoint(other.radius, other.angle)]
        expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(0.25)
      }),
    )
  })
})

describe('angles', () => {
  it('makes a year one turn', () => {
    expect(getDateAngle('2021-01-01T00:00:00.000Z')).toBe(0)
    expect(getDateAngle('2021-07-02T12:00:00.000Z')).toBeCloseTo(Math.PI, 5)
    expect(getDateAngle('2021')).toBeCloseTo(Math.PI, 5)
    expect(getDateAngle('2021-04')).toBeGreaterThan(getDateAngle('2021-04-14'))
    expect(getDateAngle('2021-04')).toBeLessThan(getDateAngle('2021-04-18'))
  })

  it('moves only the angles that are too close, evenly to both sides', () => {
    const [a, b, c] = spreadAngles([1, 1, 3], 0.4)
    expect([a, b, c].map((angle) => Number(angle.toFixed(6)))).toEqual([0.8, 1.2, 3])
  })

  it('stays within one turn', () => {
    const late = spreadAngles([6.27, 6.28, 6.28], 0.5)
    expect(late[2]).toBeLessThanOrEqual(TURN - 0.5 + 1e-9)
    const crowded = spreadAngles(new Array(40).fill(0), 0.5)
    expect(crowded[39]).toBeLessThan(TURN)
    expect(crowded[1] - crowded[0]).toBeCloseTo(TURN / 40)
  })

  it('never turns the long way round', () => {
    expect(getNearestAngle(6.2, 0.1)).toBeCloseTo(0.1 + TURN)
    expect(getNearestAngle(0.1, 6.2)).toBeCloseTo(6.2 - TURN)
  })
})

describe('stops', () => {
  const rings = growRings([record('x', '2021-04'), record('y', '2021-05')], 2023, true)
  const stops = getStops(rings, plans)

  it('follow the text, from the pith to the bark to the whole tree', () => {
    expect(stops.map(({ id }) => id)).toEqual([
      START_STOP,
      'ring-2021',
      'x',
      'y',
      'ring-2022',
      'ring-2023',
      PLANNED_STOP,
      'a',
      'b',
      'c',
      WHOLE_TREE_STOP,
    ])
    const radii = stops.slice(0, -1).map(({ view }) => view.radius)
    expect(radii[0]).toBe(0)
    expect(radii).toEqual([...radii].sort((a, b) => a - b))
  })

  it('never zoom in: the camera stays far enough to see the trunk as a whole', () => {
    const trunkRadius = rings[rings.length - 1].outerRadius
    stops.forEach(({ view }) => expect(view.distance).toBeGreaterThan(trunkRadius * 2.5))
    const distances = stops.map(({ view }) => view.distance)
    expect(Math.max(...distances) / Math.min(...distances)).toBeLessThan(1.3)
  })

  it('grow the tree one ring at a time, and show all of it at both ends', () => {
    const grown = (id: string) => stops.find((stop) => stop.id === id).view.grown
    expect([2021, 2022, 2023].map((year) => grown(`ring-${year}`))).toEqual([1, 2, 3])
    expect([START_STOP, PLANNED_STOP, WHOLE_TREE_STOP].map(grown)).toEqual([3, 3, 3])
  })

  it('follow the scroll both ways, and hold at both ends', () => {
    const positions = [100, 200, 400]
    expect(getStopProgress(positions, 0)).toBe(0)
    expect(getStopProgress(positions, 150)).toBe(0.5)
    expect(getStopProgress(positions, 200)).toBe(1)
    expect(getStopProgress(positions, 300)).toBe(1.5)
    expect(getStopProgress(positions, 9999)).toBe(2)
  })

  it('give the exact view on a stop and one in between on the way', () => {
    expect(getViewAt(stops, 2)).toEqual(stops[2].view)
    // Rests on a stop until the text is well on its way to the next one.
    expect(getViewAt(stops, 2.2)).toEqual(stops[2].view)
    expect(getViewAt(stops, stops.length + 5)).toEqual(stops[stops.length - 1].view)
    const between = getViewAt(stops, 3.5).radius
    expect(between).toBeGreaterThan(stops[3].view.radius)
    expect(between).toBeLessThan(stops[4].view.radius)
  })

  it('work without plans', () => {
    expect(getStops(rings, []).map(({ id }) => id)).toContain(PLANNED_STOP)
  })

  it('raise only the plate in view', () => {
    const view = getViewAt(stops, 8)
    expect([0, 1, 2].map((plate) => getCloseness(view.plan, plate))).toEqual([0, 1, 0])
  })
})

describe('roadmap records', () => {
  const sources = { milestones: ROADMAP_SHIPPED, donations, burns: [burn] }

  it('puts every milestone, donation and burn on the tree, each once', () => {
    const records = getTreeRecords(sources, t)
    expect(records).toHaveLength(ROADMAP_SHIPPED.length + donations.length + 1)
    expect(new Set(records.map(({ id }) => id)).size).toBe(records.length)
    const marks = growRings(records, 2026, true).flatMap((ring) => ring.marks)
    expect(marks).toHaveLength(records.length)
    expect(new Set(getTreePlans(ROADMAP_NEXT, t).map(({ id }) => id)).size).toBe(ROADMAP_NEXT.length)
  })

  it('takes a new entry of the data files without any other change', () => {
    const before = growRings(getTreeRecords(sources, t), 2026, true)
    const milestones = [...ROADMAP_SHIPPED, { date: '2024-06', text: 'New' }]
    const after = growRings(getTreeRecords({ ...sources, milestones }, t), 2026, true)
    const widthOf = (rings: typeof after, year: number) => {
      const ring = rings.find((item) => item.year === year)
      return ring.outerRadius - ring.innerRadius
    }
    expect(widthOf(before, 2024)).toBeCloseTo(getRingWidth(0))
    expect(widthOf(after, 2024)).toBeCloseTo(getRingWidth(1))
  })

  it('links donations and burns to their transaction', () => {
    const records = getTreeRecords(sources, t)
    expect(records.find(({ kind }) => kind === 'burn')).toMatchObject({
      text: '1.5 PLANT burned',
      link: { href: 'https://bscscan.com/tx/0xabc' },
    })
    expect(records.filter(({ kind }) => kind === 'donation').every(({ link }) => link)).toBe(true)
  })

  it('still has milestones and donations without the burn log', () => {
    const records = getTreeRecords({ ...sources, burns: null }, t)
    expect(records).toHaveLength(ROADMAP_SHIPPED.length + donations.length)
  })
})

describe('formatPartialDate', () => {
  it('never shows more than what is known', () => {
    expect(formatPartialDate('2021', 'en-US')).toBe('2021')
    expect(formatPartialDate('2021-04', 'en-US')).toBe('April 2021')
    expect(formatPartialDate('2021-05-03T12:40:28.000Z', 'en-US')).toBe('May 3, 2021')
  })
})
