import * as THREE from 'three'
import { createTowerGeometry } from 'views/Home/scene/LandCrops'
import { CREAM, STONE, at, box } from './shapes'

type Parts = THREE.BufferGeometry[]

const HOUSE = { width: 4, wall: 2.2, roof: 1.4, depth: 4.6 }

/** The wooden frame of one greenhouse, with vertical gardens inside. Its door is on +z. */
export const greenhouseFrame = (): Parts => {
  const { width, wall, roof, depth } = HOUSE
  const slope = Math.atan2(roof, width / 2)
  const length = Math.hypot(roof, width / 2)
  const parts: Parts = [
    box([width + 0.2, 0.3, depth + 0.2], [0, 0.15, 0], STONE),
    box([0.12, 0.12, depth], [0, wall + roof, 0], CREAM),
  ]
  ;[-depth / 2, -depth / 6, depth / 6, depth / 2].forEach((z) => {
    ;[-1, 1].forEach((side) => {
      parts.push(box([0.1, wall, 0.1], [(side * width) / 2, wall / 2, z], CREAM))
      parts.push(box([length, 0.1, 0.1], [(side * width) / 4, wall + roof / 2, z], CREAM, [0, 0, -side * slope]))
    })
  })
  ;[-1, 1].forEach((side) => parts.push(box([0.1, 0.1, depth], [(side * width) / 2, wall, 0], CREAM)))
  ;[-depth / 2, depth / 2].forEach((z) => parts.push(box([width, 0.1, 0.1], [0, wall, z], CREAM)))
  // The door stands open.
  parts.push(
    box([0.1, wall, 0.1], [-0.6, wall / 2, depth / 2], CREAM),
    box([0.1, wall, 0.1], [0.6, wall / 2, depth / 2], CREAM),
  )
  ;[-1.2, 0, 1.2].forEach((x) =>
    [-1.3, 0.4].forEach((z) =>
      parts.push(...at([createTowerGeometry()], x, z, 0, 1.55).map((part) => part.translate(0, 0.3, 0))),
    ),
  )
  return parts
}

/** The panes of one greenhouse. */
export const greenhousePanes = (): Parts => {
  const { width, wall, roof, depth } = HOUSE
  const slope = Math.atan2(roof, width / 2)
  const length = Math.hypot(roof, width / 2)
  return [
    ...[-1, 1].flatMap((side) => [
      box([0.02, wall, depth], [(side * width) / 2, wall / 2, 0], '#ffffff'),
      box([length, 0.02, depth], [(side * width) / 4, wall + roof / 2, 0], '#ffffff', [0, 0, -side * slope]),
    ]),
    box([width, wall, 0.02], [0, wall / 2, -depth / 2], '#ffffff'),
  ]
}
