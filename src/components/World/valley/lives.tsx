/* eslint-disable no-param-reassign -- a Move places the copy it is given, as three.js objects are meant to be used */
import * as THREE from 'three'
import React from 'react'
import { createCropGeometry, mergeParts, paint } from 'views/Home/scene/geometry'
import type { SETS } from '../views'
import Movers, { Move } from './Movers'
import {
  TRACTOR_WHEELS,
  createBird,
  createBlossom,
  createButterfly,
  createDuck,
  createFish,
  createPerson,
  createPickup,
  createScarecrow,
  createSheep,
  createToken,
  createTractor,
  createTractorBody,
  createWateringCan,
  createWheel,
  createWheelbarrow,
} from './figures'
import {
  BINS,
  BOOK,
  FIELD,
  GREENHOUSES,
  LAUNDRY,
  LETTER_BOX,
  PLINTHS,
  PODIUM,
  PODIUM_Z,
  POND,
  SORTER,
  TOKEN_SPOTS,
  TOKEN_TREE,
  createPage,
  createTrophy,
} from './geometries'
import { LOOP_LENGTH, cycle, getLoopSpot, hop, inAndOut, scatter } from './motion'
import { CREAM, GOLD, RED, ROOF, WOOD, WOOD_DARK, ball, box } from './shapes'

/**
 * What happens in each place. All of it is calm, and most of it on the right:
 * the page's text lies over the left.
 */

const TURN = Math.PI * 2

// People. The farmers and gardeners are those of the collectibles.
const createFarmer = () => createPerson({ shirt: '#ee6a2c' })
const createWavingFarmer = () => createPerson({ shirt: '#ee6a2c', arm: 'up' })
const createGreenFarmer = () => createPerson({ shirt: '#2f7a2c', arm: 'up' })
const createGardener = () => createPerson({ shirt: '#9cc02c', kind: 'gardener' })
const createWavingGardener = () => createPerson({ shirt: '#9cc02c', kind: 'gardener', arm: 'up' })
const createBusyGardener = () => createPerson({ shirt: '#9cc02c', kind: 'gardener', arm: 'front' })
const createPurpleGardener = () => createPerson({ shirt: '#22bfca', overalls: '#8a5cf0', kind: 'gardener', arm: 'up' })

/** Someone who stands somewhere, leans from side to side and jumps now and then. */
const stand =
  (x: number, z: number, yaw = 0, { y = 0, size = 1, offset = 0, jump = 0.5, period = 4 } = {}): Move =>
  (copy, _, time) => {
    const turn = cycle(time, period, offset)
    copy.position.set(x, y + hop(turn, jump, 0.16), z)
    copy.rotation.y = yaw + Math.sin(time * 0.7 + offset * 9) * 0.18
    copy.rotation.z = Math.sin(time * 1.9 + offset * 7) * 0.045
    copy.scale.setScalar(size)
  }

// Things many places share.
const createCloud = () =>
  mergeParts([
    ball(1, [0, 0, 0], '#ffffff', 1, [1.3, 0.62, 0.8]),
    ball(0.75, [-1.15, -0.12, 0.1], '#ffffff', 1, [1.1, 0.6, 0.8]),
    ball(0.7, [1.15, -0.14, 0], '#ffffff', 1, [1.2, 0.58, 0.8]),
  ])
const drift: Move = (copy, i, time) => {
  const turn = cycle(time, 80 + i * 14, i * 0.37 + 0.2)
  copy.position.set(-3 + turn * 24, 5.5 + scatter(i) * 0.7, -9 - i * 1.5)
  copy.scale.setScalar((0.6 + scatter(i, 2) * 0.3) * inAndOut(turn, 0.06))
}
const Clouds = <Movers create={createCloud} move={drift} count={3} />

const WINGS = ['#f2a33a', '#ffffff', '#8fd0ee', '#f6b6cf']
const flutter =
  (x: number, z: number, width: number, y = 1.5): Move =>
  (copy, i, time) => {
    const pace = 0.22 + scatter(i) * 0.12
    const t = time * pace + i * 2.4
    copy.position.set(
      x + Math.sin(t * 1.3) * width,
      y + Math.sin(t * 3.1 + i) * 0.5 + Math.sin(time * 5 + i) * 0.06,
      z + Math.cos(t) * 1.4,
    )
    // Wings towards the visitor, banking the way it goes.
    copy.rotation.x = 1.05
    copy.rotation.z = -Math.cos(t * 1.3) * 0.7
    copy.scale.set(1.15 * (0.3 + 0.7 * Math.abs(Math.sin(time * 9 + i * 2))), 1.15, 1.15)
  }

const circle =
  (x: number, y: number, z: number, radius: number, size = 1): Move =>
  (copy, i, time) => {
    const angle = time * 0.42 + i * 1.1
    copy.position.set(x + Math.cos(angle) * radius, y + Math.sin(time * 0.9 + i * 2) * 0.25, z - Math.sin(angle) * 2)
    // Birds face +x: along the circle.
    copy.rotation.y = angle + Math.PI / 2
    copy.scale.set(size, size * (0.55 + 0.6 * Math.abs(Math.sin(time * 6 + i))), size)
  }

const createDrop = () => ball(0.07, [0, 0, 0], '#5fb7e4', 0, [0.8, 1.5, 0.8])
/** Water from a can at (x, y), arching towards -x. */
const pour =
  (x: number, y: number, z: number): Move =>
  (copy, i, time) => {
    const t = cycle(time, 0.9, i / 14)
    copy.position.set(x - t * 0.75 - scatter(i) * 0.12, y - t * t * (y - 0.45), z + (scatter(i, 1) - 0.5) * 0.3)
    copy.scale.setScalar(t < 0.95 ? 1 : 0)
  }

// Gardens: she waters the bed, he picks the fruit.
const createWateringGardener = () =>
  mergeParts([
    createBusyGardener().rotateY(-Math.PI / 2),
    createWateringCan().rotateZ(0.35).translate(-0.98, 1.2, 0.36),
  ])
const water: Move = (copy, _, time) => {
  copy.position.set(7.25, 0, 0.9)
  copy.rotation.z = Math.sin(time * 1.4) * 0.03
}
const createApple = () => mergeParts([ball(0.15, [0, 0, 0], RED), box([0.03, 0.12, 0.03], [0, 0.17, 0], WOOD_DARK)])
const dropApple: Move = (copy, i, time) => {
  const turn = cycle(time, 6, i / 3)
  // Ripens on the branch, falls into the basket.
  const fall = Math.max(0, (turn - 0.72) / 0.14)
  copy.position.set(6.6 + (i - 1) * 0.18, 2.9 - Math.min(1, fall * fall) * 2.35, -1.95)
  copy.scale.setScalar(turn < 0.9 ? Math.min(1, turn * 3) : 0)
}
const BLOSSOMS = ['#f6b6cf', '#ffffff', '#f7d34a', '#c9a6f2']
const bloom: Move = (copy, i, time) => {
  const second = i >= 5
  copy.position.set(second ? 7.4 + (i - 5) * 0.62 : 2.8 + i * 0.8, 0.5, second ? -0.35 : 1)
  copy.scale.setScalar(0.35 + 0.9 * inAndOut(cycle(time, 9, scatter(i)), 0.3))
  copy.rotation.z = Math.sin(time * 1.6 + i) * 0.12
}

// Vertical gardens: vents open, water trickles from tier to tier, and the harvest goes by.
const createVent = () =>
  mergeParts([
    box([1.1, 0.05, 1.5], [0.55, 0, 0], '#e4f6f6'),
    box([1.14, 0.08, 0.08], [0.55, 0, 0.75], CREAM),
    box([1.14, 0.08, 0.08], [0.55, 0, -0.75], CREAM),
    box([0.08, 0.08, 1.5], [1.1, 0, 0], CREAM),
  ])
const openVent: Move = (copy, i, time) => {
  const { x, z, yaw } = GREENHOUSES[i % 2]
  copy.position.set(x, 3.68, z + 0.6)
  copy.rotation.order = 'YZX'
  copy.rotation.y = yaw
  copy.rotation.z = -0.58 + 0.6 * inAndOut(cycle(time, 9, i * 0.4), 0.25)
}
const trickle: Move = (copy, i, time) => {
  const t = cycle(time, 1.5, scatter(i))
  const house = GREENHOUSES[i % 2]
  copy.position.set(
    house.x + ((i >> 1) % 3) * 1.2 - 1.2 + (scatter(i, 3) - 0.5) * 0.7,
    2.2 - t * t * 1.8,
    house.z + 0.9,
  )
}
/** Back and forth along x, facing the way it goes. */
const PACE = 12
const walk = (time: number) => {
  const turn = cycle(time, PACE)
  const there = turn < 0.5
  const along = there ? turn * 2 : 2 - turn * 2
  // The turn itself takes a moment at each end.
  const edge = Math.min(1, Math.min(along, 1 - along) * 12)
  return { x: 2 + along * 8.4, yaw: there ? 0 : Math.PI, edge }
}
const walkGardener: Move = (copy, _, time) => {
  const { x, yaw, edge } = walk(time)
  copy.position.set(x - Math.cos(yaw) * 0.75, Math.abs(Math.sin(time * 6)) * 0.08 * edge, 0.4)
  copy.rotation.y = yaw + Math.PI / 2
  copy.rotation.z = Math.sin(time * 6) * 0.05 * edge
}
const pushBarrow: Move = (copy, _, time) => {
  const { x, yaw } = walk(time)
  copy.position.set(x + Math.cos(yaw) * 0.75, Math.abs(Math.sin(time * 6)) * 0.03, 0.4)
  copy.rotation.y = yaw
}

// Pond: two boats swap their cargo from shore to shore, ducks paddle and fish leap.
const createBoat = () =>
  mergeParts([
    box([1.5, 0.28, 0.72], [0, 0.14, 0], WOOD),
    paint(new THREE.ConeGeometry(0.42, 0.6, 4), WOOD, { position: [1, 0.14, 0], rotation: [0, 0, -Math.PI / 2] }),
    box([1.5, 0.08, 0.84], [0, 0.3, 0], WOOD_DARK),
    box([0.06, 1.7, 0.06], [0.1, 1.1, 0], WOOD_DARK),
    paint(new THREE.ConeGeometry(0.62, 1.35, 3), '#ffffff', {
      position: [-0.28, 1.2, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 0.12],
    }),
    ball(0.2, [-0.45, 0.46, 0], '#ffffff', 0),
  ])
const BOATS = ['#8fe09a', '#ffd257']
const sail: Move = (copy, i, time) => {
  const phase = time * 0.28 + i * Math.PI
  copy.position.set(POND.x + Math.sin(phase) * 3.6, 0.08 + Math.sin(time * 1.6 + i) * 0.03, POND.z + (i ? -1.5 : 0.5))
  copy.rotation.y = Math.cos(phase) > 0 ? 0 : Math.PI
  // It comes about slowly at each shore.
  const speed = Math.cos(phase)
  copy.rotation.y = Math.acos(Math.max(-1, Math.min(1, speed * 3)))
  copy.rotation.x = Math.sin(time * 1.3 + i) * 0.05
}
const paddle: Move = (copy, i, time) => {
  const angle = time * 0.16 + i * 0.42
  copy.position.set(
    POND.x + Math.cos(angle) * 4.6,
    0.06 + Math.sin(time * 2 + i) * 0.02,
    POND.z - Math.sin(angle) * 2.5,
  )
  copy.rotation.y = angle + Math.PI / 2
  copy.scale.setScalar(i === 0 ? 1.1 : 0.62)
}
const LEAP = 5.5
const leapSpot = (i: number) => ({ x: POND.x + (i ? 3 : -2.4), z: POND.z + (i ? 1.6 : 2) })
const leap: Move = (copy, i, time) => {
  const turn = cycle(time, LEAP, i * 0.46)
  const air = turn / 0.17
  const { x, z } = leapSpot(i)
  copy.position.set(x + air * 1.4, hop(turn, 1.25, 0.17), z)
  copy.rotation.z = 1.1 - air * 2.2
  copy.scale.setScalar(air < 1 ? 1.1 : 0)
}
const createRipple = () => paint(new THREE.RingGeometry(0.86, 1, 20), '#e6f8fd', { rotation: [-Math.PI / 2, 0, 0] })
const ripple: Move = (copy, i, time) => {
  // One ring where the fish leaves the water and one where it comes back.
  const fish = i % 2
  const landing = i > 1
  const turn = cycle(time, LEAP, fish * 0.46 - (landing ? 0.17 : 0))
  const { x, z } = leapSpot(fish)
  copy.position.set(x + (landing ? 1.4 : 0), 0.14, z)
  copy.scale.setScalar(turn < 0.25 ? 0.1 + turn * 3.4 * (1 - turn * 2) : 0)
}

// Market: flags in the wind, a seller, customers and goods that hop.
const createPennant = () =>
  paint(new THREE.ConeGeometry(0.19, 0.46, 3), '#ffffff', { rotation: [Math.PI, 0, 0], position: [0, -0.2, 0] })
const PENNANTS = [RED, GOLD, ROOF, CREAM]
const wave: Move = (copy, i, time) => {
  const t = i / 15
  copy.position.set(2 + t * 12, 3.95 - Math.sin(t * Math.PI) * 0.6, -1.9)
  copy.rotation.x = Math.sin(time * 2.4 - i * 0.7) * 0.5
  copy.rotation.z = Math.sin(time * 1.9 - i * 0.5) * 0.14
}
const createBalloon = () =>
  mergeParts([
    ball(0.42, [0, 2, 0], '#ffffff', 1, [1, 1.15, 1]),
    paint(new THREE.ConeGeometry(0.09, 0.14, 5), '#ffffff', { position: [0, 1.5, 0] }),
    box([0.02, 1.5, 0.02], [0, 0.75, 0], CREAM),
  ])
const BALLOONS = ['#e8604a', '#f2c14a', '#58b0d8']
const tug: Move = (copy, i, time) => {
  copy.position.set(2 + (i - 1) * 0.1, 1.2 + i * 0.3, -1.7)
  copy.rotation.z = (i - 1) * -0.3 + Math.sin(time * 1.1 + i * 1.3) * 0.12
  copy.rotation.x = Math.sin(time * 0.9 + i) * 0.1
}
const createGoods = () => ball(0.2, [0, 0, 0], '#ffffff')
const GOODS = ['#e8604a', '#f2c14a', '#6ccf74', '#f2a33a']
const juggle: Move = (copy, i, time) => {
  const stall = i < 3 ? 5.2 : 9.6
  copy.position.set(stall - 0.8 + (i % 3) * 0.75, 1.42 + hop(cycle(time, 3, (i % 3) / 3), 0.75, 0.3), -1)
}

// Collectibles: each in turn jumps and spins on its plinth.
const createRedPickup = () => createPickup('#e2354f', '#a81930')
const createGreenPickup = () => createPickup('#2f6b35', '#1f4a26')
const display =
  (plinth: number, size: number): Move =>
  (copy, _, time) => {
    const { x, z, height } = PLINTHS[plinth]
    const turn = cycle(time, 7.5, -plinth * 0.17)
    const air = Math.min(1, turn / 0.14)
    copy.position.set(x, 0.14 + height + hop(turn, 0.8, 0.14), z)
    // Always turning, and once more around while in the air.
    copy.rotation.y = time * 0.45 + plinth * 1.2 + air * air * (3 - 2 * air) * TURN
    copy.scale.setScalar(size)
  }
const displayFarmer = display(1, 1.15)
const displayGardener = display(3, 1.15)
const displayTractor = display(0, 0.68)
const displayPickup = display(2, 0.68)
const displayGreenPickup = display(4, 0.68)
const createSpark = () =>
  mergeParts([
    paint(new THREE.OctahedronGeometry(0.13), GOLD, { scale: [0.45, 1.5, 0.45] }),
    paint(new THREE.OctahedronGeometry(0.13), GOLD, { scale: [1.5, 0.45, 0.45] }),
  ])
const glitter: Move = (copy, i, time) => {
  const { x, z, height } = PLINTHS[i % PLINTHS.length]
  const turn = cycle(time, 4 + scatter(i), scatter(i, 1))
  const angle = scatter(i, 2) * TURN + time * 0.3
  copy.position.set(x + Math.cos(angle) * 1.25, height + 0.4 + turn * 2.3, z + Math.sin(angle) * 1.1)
  copy.rotation.y = time * 1.6 + i
  copy.scale.setScalar(inAndOut(turn, 0.3))
}

// Collectibles farms: the tractor goes round, and the crops come up behind it.
const SPEED = 1.5
const driveBody: Move = (copy, _, time) => {
  const { x, z, yaw } = getLoopSpot(time * SPEED)
  copy.position.set(FIELD.x + x, 0.05 + Math.abs(Math.sin(time * 7)) * 0.03, FIELD.z + z)
  copy.rotation.y = yaw
}
const driveWheel: Move = (copy, i, time) => {
  const { x, z, yaw } = getLoopSpot(time * SPEED)
  const wheel = TRACTOR_WHEELS[i]
  copy.position.set(
    FIELD.x + x + Math.cos(yaw) * wheel.x + Math.sin(yaw) * wheel.z,
    0.04 + wheel.size / 2,
    FIELD.z + z - Math.sin(yaw) * wheel.x + Math.cos(yaw) * wheel.z,
  )
  copy.rotation.y = yaw
  copy.rotation.z = (-time * SPEED) / (wheel.size / 2)
  copy.scale.setScalar(wheel.size)
}
const FIELD_CROPS = 20
const createFieldCrop = () => createCropGeometry().scale(1.7, 1.7, 1.7)
const sprout: Move = (copy, i, time) => {
  const spot = (i / FIELD_CROPS) * LOOP_LENGTH
  const { x, z } = getLoopSpot(spot)
  // The share of a round since the tractor went by.
  const since = cycle(time * SPEED - spot, LOOP_LENGTH)
  const grown = Math.max(0, Math.min(1, (since - 0.1) / 0.3, (0.915 - since) / 0.03))
  copy.position.set(FIELD.x + x, 0.03, FIELD.z + z)
  copy.rotation.y = i * 1.3
  copy.rotation.z = Math.sin(time * 1.7 + i) * 0.06
  copy.scale.setScalar(grown * (2 - grown))
}
const swayScarecrow: Move = (copy, _, time) => {
  copy.position.set(FIELD.x + 1.4, 0, FIELD.z)
  copy.rotation.z = Math.sin(time * 1.2) * 0.07
  copy.rotation.y = 0.2 + Math.sin(time * 0.6) * 0.25
}
const earn: Move = (copy, i, time) => {
  const turn = cycle(time, 3.2, i / 4)
  copy.position.set(FIELD.x - 2 + i * 0.75, 1 + turn * 2, FIELD.z)
  copy.rotation.y = time * 2.4 + i
  copy.scale.setScalar(1.15 * inAndOut(turn, 0.25))
}
const parkPickup: Move = (copy, _, time) => {
  copy.position.set(12, 0, -3.4)
  copy.rotation.y = -0.5
  copy.scale.set(1.1, 1.1 + Math.sin(time * 9) * 0.006, 1.1)
}

// Documentation: the book turns its own pages, and what they say floats up.
const turnPage: Move = (copy, i, time) => {
  const turn = cycle(time, 7, i / 2)
  const open = Math.max(0, Math.min(1, (turn - 0.3) / 0.28))
  const angle = open * open * (3 - 2 * open) * Math.PI
  copy.rotation.order = 'XYZ'
  copy.position.set(BOOK.x, BOOK.y + 0.13, BOOK.z + 0.17)
  copy.rotation.x = -BOOK.tilt
  copy.rotation.y = -angle
  // Lies flat on either side, so it can start over unseen.
  copy.scale.setScalar(turn > 0.05 && turn < 0.95 ? 1 : 0)
}
const createIdea = () => createCropGeometry().scale(0.9, 0.9, 0.9)
const inspire: Move = (copy, i, time) => {
  const turn = cycle(time, 6, i / 5)
  copy.position.set(BOOK.x - 1.6 + scatter(i) * 3.2 + Math.sin(time + i) * 0.2, 2.2 + turn * 2.4, BOOK.z + 0.5)
  copy.rotation.y = time * 0.8 + i
  copy.scale.setScalar(inAndOut(turn, 0.3))
}
const readFarmer = stand(9, -0.7, -0.9, { offset: 0.2, jump: 0.35, period: 7 })
const readGardener = stand(2.9, -0.5, 0.9, { offset: 0.7, jump: 0.35, period: 7 })

// Village: letters fly to the box, whose flag goes up, and the laundry dries.
const POST_SECONDS = 5
const createLetter = () =>
  mergeParts([
    box([0.62, 0.42, 0.04], [0, 0, 0], '#ffffff'),
    ...[-1, 1].map((side) => box([0.36, 0.03, 0.02], [side * 0.15, 0.08, 0.03], '#b9b2a4', [0, 0, side * 0.6])),
    ball(0.05, [0, 0, 0.03], RED, 0),
  ])
const post: Move = (copy, i, time) => {
  const turn = cycle(time, POST_SECONDS, i / 3)
  const t = Math.min(1, turn / 0.8)
  copy.position.set(
    LETTER_BOX.x - 7 + t * 7,
    2.6 + Math.sin(t * Math.PI) * 1.7 - t * 0.85 + Math.sin(t * 14) * 0.12,
    LETTER_BOX.z + 0.6 - t * 0.2,
  )
  copy.rotation.z = Math.sin(t * 9) * 0.25
  copy.rotation.y = Math.sin(t * 7) * 0.4
  copy.scale.setScalar(turn < 0.8 ? Math.min(1, t * 6, (1 - t) * 8) : 0)
}
const createPostFlag = () =>
  mergeParts([box([0.06, 0.6, 0.06], [0, 0.3, 0], GOLD), box([0.06, 0.24, 0.36], [0, 0.5, 0.18], GOLD)])
const raiseFlag: Move = (copy, _, time) => {
  // Up as each letter arrives.
  const turn = cycle(time, POST_SECONDS / 3, 0.4)
  copy.position.set(LETTER_BOX.x + 0.42, 1.7, LETTER_BOX.z - 0.05)
  copy.rotation.x = 1.5 * (1 - inAndOut(turn, 0.25))
}
const createShirt = () =>
  mergeParts([
    box([0.5, 0.66, 0.05], [0, -0.36, 0], '#ffffff'),
    ...[-1, 1].map((side) => box([0.28, 0.24, 0.05], [side * 0.34, -0.18, 0], '#ffffff', [0, 0, side * -0.5])),
  ])
const SHIRTS = ['#ee6a2c', '#9cc02c', '#58b0d8']
const dry: Move = (copy, i, time) => {
  copy.position.set(LAUNDRY.from + 0.65 + i * 0.95, LAUNDRY.y, LAUNDRY.z)
  copy.rotation.x = 0.12 + Math.sin(time * 2 - i * 0.8) * 0.28
  copy.rotation.z = Math.sin(time * 1.4 + i) * 0.05
}
const greet = stand(4.1, -0.7, 0.1, { offset: 0.1 })

// Vote: around the stump, whoever jumps sends a ballot to the box.
const SEATS = [
  { x: 2.7, z: -1.1, yaw: 1.1 },
  { x: 4.2, z: -3.6, yaw: 0.6 },
  { x: 7.8, z: -3.6, yaw: -0.6 },
  { x: 9.3, z: -1.1, yaw: -1.1 },
]
const ROUND = 6.4
const attend =
  (first: number): Move =>
  (copy, i, time) => {
    const { x, z, yaw } = SEATS[first + i * 2]
    copy.position.set(x, hop(cycle(time, ROUND, -(first + i * 2) / 4), 0.55, 0.1), z)
    copy.rotation.y = yaw
    copy.rotation.z = Math.sin(time * 1.7 + first + i * 2) * 0.05
  }
const attendFarmers = attend(0)
const attendGardeners = attend(1)
const createBallot = () =>
  mergeParts([box([0.4, 0.5, 0.03], [0, 0, 0], '#ffffff'), box([0.2, 0.06, 0.05], [0, 0.05, 0], '#3f9f50')])
const cast: Move = (copy, i, time) => {
  const turn = cycle(time, ROUND, -i / 4 - 0.04)
  const t = turn / 0.2
  const { x, z } = SEATS[i]
  copy.position.set(x + (6 - x) * t, 2 + Math.sin(t * Math.PI) * 1.5 - t * 0.15, z + (-2.4 - z) * t)
  copy.rotation.y = t * TURN
  copy.scale.setScalar(t < 1 ? Math.min(1, t * 8, (1 - t) * 6 + 0.3) : 0)
}

// Great tree: a swing, falling leaves and birds around the crown.
const createSwing = () =>
  mergeParts([
    ...[-0.36, 0.36].map((x) => box([0.03, 2.55, 0.03], [x, -1.27, 0], CREAM)),
    box([0.92, 0.08, 0.38], [0, -2.55, 0], WOOD),
    createPerson({ shirt: '#9cc02c', kind: 'gardener' }).scale(0.62, 0.62, 0.62).translate(0, -2.5, 0),
  ])
const swing: Move = (copy, _, time) => {
  copy.position.set(8.6, 3.6, -2.1)
  copy.rotation.x = Math.sin(time * 1.7) * 0.42
}
const createLeaf = () => ball(0.14, [0, 0, 0], '#6fce6f', 0, [1.3, 0.2, 0.8])
const fallLeaf: Move = (copy, i, time) => {
  const turn = cycle(time, 7 + scatter(i) * 3, scatter(i, 1))
  copy.position.set(
    3.6 + scatter(i, 2) * 5.4 + Math.sin(time * 1.2 + i) * 0.5,
    4.6 - turn * 4.5,
    -2 + scatter(i, 3) * 2.2,
  )
  copy.rotation.set(Math.sin(time * 1.8 + i) * 0.8, time * 0.6 + i, Math.cos(time * 1.5 + i) * 0.6)
  copy.scale.setScalar(inAndOut(turn, 0.1))
}
const visitTree = stand(3.3, -0.3, 0.7, { offset: 0.5 })

// Windmill: sheep, and a kite in the wind that turns the blades.
const graze: Move = (copy, i, time) => {
  const turn = cycle(time, 5 + i, scatter(i))
  copy.position.set([8.4, 9.8, 2.6][i], hop(turn, 0.45, 0.12) + (i === 2 ? 0.1 : 0), [0.2, -0.9, 0.3][i])
  copy.rotation.y = [Math.PI + 0.4, 0.5, 0.2][i] + Math.sin(time * 0.4 + i) * 0.25
  // The head goes down to the grass.
  copy.rotation.z = -0.12 * inAndOut(cycle(time, 4, i * 0.3), 0.3)
}
const KITE = { hand: [11.9, 2.05, -0.6], length: 4.4 }
const createKite = () =>
  mergeParts([
    paint(new THREE.OctahedronGeometry(0.6), '#e8604a', { position: [0, KITE.length, 0], scale: [0.75, 1.05, 0.08] }),
    box([0.03, 1.2, 0.06], [0, KITE.length, 0.03], CREAM),
    ...[0.9, 1.25, 1.6].map((y, i) =>
      ball(0.1, [Math.sin(i * 2) * 0.1, KITE.length - y, 0], i % 2 ? GOLD : '#58b0d8', 0, [1.6, 0.6, 0.4]),
    ),
    box([0.015, KITE.length, 0.015], [0, KITE.length / 2, 0], CREAM),
  ])
const flyKite: Move = (copy, _, time) => {
  const [x, y, z] = KITE.hand
  copy.position.set(x, y, z)
  copy.rotation.z = 0.35 + Math.sin(time * 0.8) * 0.2
  copy.rotation.x = Math.sin(time * 1.6) * 0.1
}
const holdKite = stand(11.3, -0.6, 0, { jump: 0 })

// Teams: their flags in the wind, and a ball that goes round.
const TEAM_COLORS = ['#4c9fc4', '#e5bd57', '#e06a50']
const TENTS = [
  { x: 2.2, z: -3 },
  { x: 6, z: -4.2 },
  { x: 9.8, z: -3 },
]
const createFlag = () =>
  mergeParts(
    [0, 1, 2, 3].map((i) =>
      box([0.26, 0.56, 0.03], [0.13 + i * 0.25, 0, Math.sin(i * 1.7) * 0.06], '#ffffff', [0, i % 2 ? 0.35 : -0.35, 0]),
    ),
  )
const wave3: Move = (copy, i, time) => {
  const { x, z } = TENTS[i]
  copy.position.set(x + 0.04, 3.36, z)
  copy.rotation.y = Math.sin(time * 1.5 + i * 1.4) * 0.45
  copy.rotation.z = Math.sin(time * 3 + i) * 0.06
  copy.scale.set(0.95 + Math.sin(time * 4.2 + i) * 0.07, 1, 1)
}
const PLAYERS = [
  { x: 3.7, z: 0, yaw: 0.8 },
  { x: 6, z: -1.9, yaw: 0 },
  { x: 8.4, z: 0, yaw: -0.8 },
]
const PASS = 1.4
const play =
  (player: number): Move =>
  (copy, _, time) => {
    const { x, z, yaw } = PLAYERS[player]
    // Jumps as the ball arrives.
    const turn = cycle(time, PASS * 3, (0.32 - player) / 3)
    copy.position.set(x, hop(turn, 0.45, 0.2), z)
    copy.rotation.y = yaw + Math.sin(time * 0.8 + player) * 0.1
  }
const playBlue = play(0)
const playGold = play(1)
const playRed = play(2)
const createBluePlayer = () => createPerson({ shirt: TEAM_COLORS[0], arm: 'up' })
const createGoldPlayer = () => createPerson({ shirt: TEAM_COLORS[1], kind: 'gardener', arm: 'up' })
const createRedPlayer = () => createPerson({ shirt: TEAM_COLORS[2], arm: 'up' })
const createBall = () =>
  mergeParts([
    ball(0.25, [0, 0, 0], '#ffffff'),
    box([0.52, 0.1, 0.1], [0, 0, 0], RED),
    box([0.1, 0.52, 0.1], [0, 0, 0], '#4c9fc4'),
  ])
const pass: Move = (copy, _, time) => {
  const throws = time / PASS
  const from = Math.floor(throws) % 3
  const a = PLAYERS[from]
  const b = PLAYERS[(from + 1) % 3]
  const t = throws % 1
  copy.position.set(a.x + (b.x - a.x) * t, 2.45 + Math.sin(t * Math.PI) * 1.3, a.z + (b.z - a.z) * t)
  copy.rotation.z = -time * 4
}

// Development Fund: coins fill the chest, and what it pays for grows.
const save: Move = (copy, i, time) => {
  const turn = cycle(time, 3.6, i / 5)
  const fall = Math.min(1, turn / 0.6)
  copy.position.set(6.4 + (scatter(i) - 0.5) * 1.2, 4.4 - fall * fall * 3.4, 0.05)
  copy.rotation.y = time * 3 + i * 2
  copy.scale.setScalar(turn < 0.6 ? Math.min(1, turn * 8) * 1.15 : 0)
}
const createYoungTree = () =>
  mergeParts([
    box([0.13, 0.5, 0.13], [0, 0.25, 0], '#6b3f2a'),
    paint(new THREE.ConeGeometry(0.52, 0.9, 7), '#3fa651', { position: [0, 0.85, 0] }),
    paint(new THREE.ConeGeometry(0.38, 0.75, 7), '#5cc96d', { position: [0, 1.35, 0] }),
  ])
const YOUNG = [1.6, 4.7, 8.2, 9.9, 11.5, 13]
const growTree: Move = (copy, i, time) => {
  const turn = cycle(time, 13, scatter(i, 4))
  // Springs up a little too far, then settles.
  const up = Math.min(1, turn / 0.16)
  const spring = up < 1 ? up * (1 + Math.sin(up * Math.PI) * 0.35) : 1
  copy.position.set(YOUNG[i], 0, -1.7 + (i % 2) * 0.7)
  copy.rotation.z = Math.sin(time * 1.4 + i) * 0.03
  copy.scale.setScalar(1.25 * spring * Math.min(1, (1 - turn) / 0.05))
}
const createPlanter = () =>
  mergeParts([
    createPerson({ shirt: '#ee6a2c', arm: 'front' }).rotateY(-Math.PI / 2),
    createWateringCan().rotateZ(0.35).translate(-0.98, 1.2, 0.36),
  ])
const waterSapling: Move = (copy, _, time) => {
  copy.position.set(4.75, 0, 0)
  copy.rotation.z = Math.sin(time * 1.4) * 0.03
  copy.scale.setScalar(0.85)
}
const cheer = stand(8.4, 0.3, -0.4, { offset: 0.3 })

// Profile: the winner jumps for joy, trophies shine and confetti comes down.
const onStep =
  (step: number, offset: number): Move =>
  (copy, _, time) => {
    const { x, height } = PODIUM[step]
    const turn = cycle(time, 2.6, offset)
    copy.position.set(x, height + 0.07 + hop(turn, step === 1 ? 0.6 : 0.25, 0.26), PODIUM_Z + 0.1)
    copy.rotation.y = Math.sin(time * 0.8 + step) * 0.2
    copy.rotation.z = Math.sin(time * 2 + step) * 0.05
  }
const winFirst = onStep(1, 0)
const winSecond = onStep(0, 0.4)
const winThird = onStep(2, 0.7)
const shine: Move = (copy, i, time) => {
  copy.position.set(i ? 9.9 : 1.6, 0.35 + Math.sin(time * 1.4 + i * 2) * 0.12, i ? 0.4 : 0.2)
  copy.rotation.y = time * 0.7 + i
  copy.scale.setScalar(1.15)
}
const createConfetti = () => box([0.16, 0.02, 0.1], [0, 0, 0], '#ffffff')
const CONFETTI = ['#e8604a', '#f2c14a', '#58b0d8', '#6ccf74', '#f6b6cf']
const celebrate: Move = (copy, i, time) => {
  const turn = cycle(time, 5 + scatter(i) * 3, scatter(i, 1))
  copy.position.set(
    1 + scatter(i, 2) * 9.6 + Math.sin(time * 1.3 + i) * 0.3,
    5.4 - turn * 5.3,
    PODIUM_Z - 0.6 + scatter(i, 3) * 2.6,
  )
  copy.rotation.set(time * 2 + i, time * 1.4 + i, time * 1.1)
  copy.scale.setScalar(1.2 * inAndOut(turn, 0.08))
}

// Tree token: coins ripen on a young tree that is looked after.
const ripen: Move = (copy, i, time) => {
  const [dx, y, dz] = TOKEN_SPOTS[i]
  const turn = cycle(time, 11, i / TOKEN_SPOTS.length)
  // Drops into the pot's soil at the very end.
  const fall = Math.max(0, (turn - 0.9) / 0.1)
  copy.position.set(TOKEN_TREE.x + dx, y - 0.2 - fall * fall * (y - 1.4), TOKEN_TREE.z + dz + 0.35)
  copy.rotation.y = Math.sin(time * 1.3 + i * 2) * 0.7
  copy.rotation.z = Math.sin(time * 1.8 + i) * 0.1
  copy.scale.setScalar(1.35 * Math.min(1, turn * 2.4) * (fall > 0.97 ? 0 : 1))
}
const waterYoungTree: Move = (copy, _, time) => {
  copy.position.set(3, 0, 0.4)
  copy.rotation.y = Math.PI
  copy.rotation.z = Math.sin(time * 1.4) * 0.03
}
/** The same water, arching towards +x. */
const pourOnTree: Move = (copy, i, time) => {
  pour(0, 1.45, 0.05)(copy, i, time)
  copy.position.x = 4.35 - copy.position.x
}
const climb: Move = (copy, _, time) => {
  // Up the ladder, a look around, and down again.
  const up = inAndOut(cycle(time, 12), 0.28)
  copy.position.set(9.05 + up * 0.12, 0.1 + up * 1.35 + Math.abs(Math.sin(time * 5)) * 0.05, -1.05 - up * 0.3)
  copy.rotation.y = Math.PI - 0.5
  copy.rotation.z = Math.sin(time * 5) * 0.04
  copy.scale.setScalar(0.9)
}

// Fund wallets: the coins are sorted 45, 45 and 10.
const SPLIT = [0, 1, 0, 1, 0, 1, 0, 1, 0, 2]
const TOSS = 0.8
const COINS = 4
const sort: Move = (copy, i, time) => {
  // Every coin takes the next throw. Ten throws make one 45/45/10 split, as near as ten coins get.
  const round = Math.floor(time / TOSS / COINS - i / COINS)
  const turn = cycle(time, TOSS * COINS, -i / COINS)
  const share = SPLIT[(((round * COINS + i) % SPLIT.length) + SPLIT.length) % SPLIT.length]
  const t = turn / 0.42
  const bin = BINS[share]
  copy.position.set(
    SORTER.x + (bin.x - SORTER.x) * t,
    1.9 + Math.sin(t * Math.PI) * 1.05 - t * 0.45,
    SORTER.z + (bin.z - SORTER.z) * t,
  )
  copy.rotation.y = time * 5
  copy.rotation.x = t * 3
  copy.scale.setScalar(t < 1 ? 1.25 * Math.min(1, t * 8) : 0)
}
const throwCoins: Move = (copy, _, time) => {
  const beat = cycle(time, TOSS)
  copy.position.set(SORTER.x, hop(beat, 0.14, 0.4), SORTER.z)
  copy.rotation.y = Math.PI + Math.sin(time * 0.9) * 0.5
}
const standBy = stand(12.4, -0.8, -0.7, { offset: 0.35 })

const flutterGardens = flutter(5.5, 0.6, 3.6, 1.9)
const flutterGreenhouse = flutter(5.5, 1.6, 4, 2.4)
const flutterPond = flutter(5, 0.6, 4, 1.3)
const flutterVillage = flutter(3, 0.6, 2.6, 1.2)
const pourOnBed = pour(5.95, 1.5, 1.25)
const pourOnSapling = pour(3.78, 1.3, 0.3)
const flutterNursery = flutter(5.6, 0.4, 3.6, 2.6)
const circleSorting = circle(7.5, 4.6, -5, 4.5)
const circleTree = circle(6.2, 5.6, -2.2, 4)
const circleGrove = circle(8, 4.4, -4, 5)
const circleMill = circle(8, 5.2, -3, 4.5)
const sellGoods = stand(5.2, -2.1, 0, { y: 0.25, offset: 0.3 })
const sellMore = stand(9.6, -2.5, 0, { y: 0.25, offset: 0.8 })
const shop = stand(7.4, -0.1, 2.4, { offset: 0.55, period: 5 })
const visitGallery = stand(-0.9, 0.2, 1.2, { offset: 0.4 })
const watchField = stand(FIELD.x - 1.1, FIELD.z, 0.3, { offset: 0.2 })

/** What moves in each set. */
export const LIVES: Record<keyof typeof SETS, React.ReactNode> = {
  gardens: (
    <>
      {Clouds}
      <Movers create={createWateringGardener} move={water} />
      <Movers create={createDrop} move={pourOnBed} count={14} />
      <Movers create={createApple} move={dropApple} count={3} />
      <Movers create={createBlossom} move={bloom} count={10} colors={BLOSSOMS} />
      <Movers create={createButterfly} move={flutterGardens} count={4} colors={WINGS} />
    </>
  ),
  greenhouse: (
    <>
      {Clouds}
      <Movers create={createVent} move={openVent} count={2} />
      <Movers create={createDrop} move={trickle} count={24} />
      <Movers create={createBusyGardener} move={walkGardener} />
      <Movers create={createWheelbarrow} move={pushBarrow} />
      <Movers create={createButterfly} move={flutterGreenhouse} count={3} colors={WINGS} />
    </>
  ),
  pond: (
    <>
      {Clouds}
      <Movers create={createBoat} move={sail} count={2} colors={BOATS} />
      <Movers create={createDuck} move={paddle} count={4} />
      <Movers create={createFish} move={leap} count={2} />
      <Movers create={createRipple} move={ripple} count={4} />
      <Movers create={createButterfly} move={flutterPond} count={3} colors={WINGS} />
    </>
  ),
  fair: (
    <>
      {Clouds}
      <Movers create={createPennant} move={wave} count={16} colors={PENNANTS} />
      <Movers create={createBalloon} move={tug} count={3} colors={BALLOONS} />
      <Movers create={createGoods} move={juggle} count={6} colors={GOODS} />
      <Movers create={createGardener} move={sellGoods} />
      <Movers create={createGreenFarmer} move={sellMore} />
      <Movers create={createWavingFarmer} move={shop} />
    </>
  ),
  gallery: (
    <>
      {Clouds}
      <Movers create={createFarmer} move={displayFarmer} />
      <Movers create={createPurpleGardener} move={displayGardener} />
      <Movers create={createTractor} move={displayTractor} />
      <Movers create={createRedPickup} move={displayPickup} />
      <Movers create={createGreenPickup} move={displayGreenPickup} />
      <Movers create={createSpark} move={glitter} count={15} />
      <Movers create={createWavingGardener} move={visitGallery} />
    </>
  ),
  yard: (
    <>
      {Clouds}
      <Movers create={createFieldCrop} move={sprout} count={FIELD_CROPS} />
      <Movers create={createTractorBody} move={driveBody} />
      <Movers create={createWheel} move={driveWheel} count={TRACTOR_WHEELS.length} />
      <Movers create={createScarecrow} move={swayScarecrow} />
      <Movers create={createWavingFarmer} move={watchField} />
      <Movers create={createToken} move={earn} count={4} />
      <Movers create={createGreenPickup} move={parkPickup} />
    </>
  ),
  library: (
    <>
      {Clouds}
      <Movers create={createPage} move={turnPage} count={2} />
      <Movers create={createIdea} move={inspire} count={5} />
      <Movers create={createWavingFarmer} move={readFarmer} />
      <Movers create={createGardener} move={readGardener} />
    </>
  ),
  village: (
    <>
      {Clouds}
      <Movers create={createLetter} move={post} count={3} />
      <Movers create={createPostFlag} move={raiseFlag} />
      <Movers create={createShirt} move={dry} count={3} colors={SHIRTS} />
      <Movers create={createWavingGardener} move={greet} />
      <Movers create={createButterfly} move={flutterVillage} count={3} colors={WINGS} />
    </>
  ),
  council: (
    <>
      {Clouds}
      <Movers create={createWavingFarmer} move={attendFarmers} count={2} />
      <Movers create={createWavingGardener} move={attendGardeners} count={2} />
      <Movers create={createBallot} move={cast} count={4} />
    </>
  ),
  greatTree: (
    <>
      {Clouds}
      <Movers create={createSwing} move={swing} />
      <Movers create={createLeaf} move={fallLeaf} count={12} />
      <Movers create={createBird} move={circleTree} count={3} />
      <Movers create={createWavingFarmer} move={visitTree} />
    </>
  ),
  windmill: (
    <>
      {Clouds}
      <Movers create={createSheep} move={graze} count={3} />
      <Movers create={createWavingGardener} move={holdKite} />
      <Movers create={createKite} move={flyKite} />
      <Movers create={createBird} move={circleMill} count={3} />
    </>
  ),
  camp: (
    <>
      {Clouds}
      <Movers create={createFlag} move={wave3} count={3} colors={TEAM_COLORS} />
      <Movers create={createBluePlayer} move={playBlue} />
      <Movers create={createGoldPlayer} move={playGold} />
      <Movers create={createRedPlayer} move={playRed} />
      <Movers create={createBall} move={pass} />
    </>
  ),
  podium: (
    <>
      {Clouds}
      <Movers create={createWavingFarmer} move={winFirst} />
      <Movers create={createWavingGardener} move={winSecond} />
      <Movers create={createGreenFarmer} move={winThird} />
      <Movers create={createTrophy} move={shine} count={2} />
      <Movers create={createConfetti} move={celebrate} count={44} colors={CONFETTI} />
    </>
  ),
  nursery: (
    <>
      {Clouds}
      <Movers create={createToken} move={ripen} count={TOKEN_SPOTS.length} />
      <Movers create={createWateringGardener} move={waterYoungTree} />
      <Movers create={createDrop} move={pourOnTree} count={14} />
      <Movers create={createFarmer} move={climb} />
      <Movers create={createButterfly} move={flutterNursery} count={3} colors={WINGS} />
    </>
  ),
  sorting: (
    <>
      {Clouds}
      <Movers create={createToken} move={sort} count={COINS} />
      <Movers create={createWavingFarmer} move={throwCoins} />
      <Movers create={createWavingGardener} move={standBy} />
      <Movers create={createBird} move={circleSorting} count={3} />
    </>
  ),
  grove: (
    <>
      {Clouds}
      <Movers create={createToken} move={save} count={5} />
      <Movers create={createYoungTree} move={growTree} count={YOUNG.length} />
      <Movers create={createPlanter} move={waterSapling} />
      <Movers create={createDrop} move={pourOnSapling} count={14} />
      <Movers create={createWavingGardener} move={cheer} />
      <Movers create={createBird} move={circleGrove} count={3} />
    </>
  ),
}
