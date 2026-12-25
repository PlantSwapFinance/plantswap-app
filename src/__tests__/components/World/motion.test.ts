import { LOOP, LOOP_LENGTH, cycle, getLoopSpot, hop, inAndOut, scatter } from 'components/World/valley/motion'

describe('motion', () => {
  it('cycles between 0 and 1, whatever the offset', () => {
    expect(cycle(5, 4)).toBeCloseTo(0.25)
    expect(cycle(0, 4, -0.25)).toBeCloseTo(0.75)
  })

  it('jumps once, then waits on the ground', () => {
    expect(hop(0, 2, 0.5)).toBe(0)
    expect(hop(0.25, 2, 0.5)).toBeCloseTo(2)
    expect(hop(0.7, 2, 0.5)).toBe(0)
  })

  it('comes and goes without a jump', () => {
    expect(inAndOut(0)).toBe(0)
    expect(inAndOut(0.5)).toBe(1)
    expect(inAndOut(1)).toBe(0)
  })

  it('scatters steadily', () => {
    expect(scatter(3)).toBe(scatter(3))
    expect(scatter(3)).not.toBe(scatter(4))
  })
})

describe('getLoopSpot', () => {
  it('has no gap, and faces the way it goes', () => {
    const step = 0.01
    for (let d = 0; d < LOOP_LENGTH; d += 0.05) {
      const a = getLoopSpot(d)
      const b = getLoopSpot(d + step)
      expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeLessThan(step * 1.01)
      expect((b.x - a.x) / step).toBeCloseTo(Math.cos(a.yaw), 1)
      expect((b.z - a.z) / step).toBeCloseTo(-Math.sin(a.yaw), 1)
    }
  })

  it('starts over after one round', () => {
    expect(getLoopSpot(LOOP_LENGTH + 1).x).toBeCloseTo(getLoopSpot(1).x)
    expect(getLoopSpot(-1).x).toBeLessThan(-LOOP.half)
  })
})
