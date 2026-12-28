import { CameraFit, Point, getCameraAxes, getFitDistance, getSink } from 'components/FarmView/camera'

const points: Point[] = [
  [-9, 0, 3],
  [9, 0, 3],
  [0, 4, 0],
  [6, 5, -8],
]
const fit: CameraFit = { points, target: [0, 1, 0], yaw: 0.4, pitch: 0.3, side: 0.5, top: 0.2, bottom: 0.25 }

/** Where a point is in the picture, as tangents from its middle. */
const project = ({ target, yaw, pitch }: CameraFit, distance: number, point: Point) => {
  const { right, up, back } = getCameraAxes(yaw, pitch)
  const dot = (axis: Point) => axis.reduce((sum, value, i) => sum + value * (point[i] - target[i]), 0)
  const depth = distance - dot(back)
  return { x: dot(right) / depth, y: dot(up) / depth }
}

const isInPicture = (given: CameraFit, distance: number) =>
  given.points.every((point) => {
    const { x, y } = project(given, distance, point)
    return Math.abs(x) <= given.side + 1e-9 && y <= given.top + 1e-9 && -y <= given.bottom + 1e-9
  })

describe('getFitDistance', () => {
  it('keeps every point in the picture, from any side', () => {
    ;[-0.6, 0, 0.6].forEach((yaw) => {
      const turned = { ...fit, yaw }
      expect(isInPicture(turned, getFitDistance(turned))).toBe(true)
    })
  })

  it('goes no further away than it has to', () => {
    expect(isInPicture(fit, getFitDistance(fit) * 0.99)).toBe(false)
  })
})

describe('getSink', () => {
  it('lowers the farm in the picture without losing any of it', () => {
    const wide = { ...fit, bottom: 0.6 }
    const distance = getFitDistance(wide)
    const sink = getSink(wide, distance, 0.6)
    const lowered: CameraFit = { ...wide, target: [0, 1 + sink, 0] }

    expect(sink).toBeGreaterThan(0)
    expect(project(lowered, distance, points[0]).y).toBeLessThan(project(wide, distance, points[0]).y)
    expect(isInPicture(lowered, getFitDistance(lowered))).toBe(true)
  })
})
