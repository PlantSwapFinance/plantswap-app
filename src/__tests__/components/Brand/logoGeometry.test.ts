import {
  LEFT_LEAF,
  LOGO_LINE_WIDTH,
  LOGO_SIZE,
  RIGHT_LEAF,
  getLeafReach,
  getLeafTone,
  getLineDistance,
  getLogoSpots,
  toSvgShape,
} from 'components/Brand/logoGeometry'

describe('the PlantSwap mark', () => {
  it('has the light half of each leaf above its middle and the dark half below', () => {
    expect(getLeafTone([320, 180])).toBe('light')
    expect(getLeafTone([420, 240])).toBe('dark')
    expect(getLeafTone([170, 120])).toBe('light')
    expect(getLeafTone([70, 150])).toBe('dark')
    expect(getLeafTone([240, 450])).toBeNull()
    expect(getLeafTone([500, 20])).toBeNull()
  })

  it('knows where its lines are', () => {
    expect(getLineDistance([207.4, 226.2])).toBeLessThan(0.5)
    expect(getLineDistance([500, 500])).toBeGreaterThan(100)
  })

  it('has leaves that are pointed at both ends and widest between them', () => {
    ;(['light', 'dark'] as const).forEach((half) => {
      expect(getLeafReach(0, half)).toBe(0)
      expect(getLeafReach(1, half)).toBe(0)
      expect(getLeafReach(0.5, half)).toBeGreaterThan(0.15)
      expect(getLeafReach(0.5, half)).toBeLessThan(0.4)
      for (let share = 0.05; share < 1; share += 0.05) expect(getLeafReach(share, half)).toBeGreaterThan(0)
    })
  })

  it('draws closed shapes', () => {
    ;[LEFT_LEAF, RIGHT_LEAF].forEach((leaf) => {
      const shape = toSvgShape(leaf.light, leaf.middle)
      expect(shape.startsWith('M')).toBe(true)
      expect(shape.endsWith('Z')).toBe(true)
      expect(shape).not.toContain('NaN')
    })
  })
})

describe('getLogoSpots', () => {
  const spots = getLogoSpots(10)

  it('fills both halves of both leaves, and nothing else', () => {
    const count = (tone: string, left: boolean) =>
      spots.filter((spot) => spot.tone === tone && spot.x < 0 === left).length
    ;['light', 'dark'].forEach((tone) => {
      expect(count(tone, true)).toBeGreaterThan(20)
      expect(count(tone, false)).toBeGreaterThan(20)
    })
    // The stem's part of the logo stays free.
    spots.forEach(({ y }) => expect(y).toBeGreaterThan(-0.12))
  })

  it('leaves the lines free', () => {
    spots.forEach(({ x, y }) => {
      const point = [x * LOGO_SIZE + 240, 278 - y * LOGO_SIZE] as const
      expect(getLineDistance(point)).toBeGreaterThan(LOGO_LINE_WIDTH / 2)
    })
  })
})
