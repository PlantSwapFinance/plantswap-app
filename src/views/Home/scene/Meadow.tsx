import type { Camera } from 'three'
import React from 'react'
import { useScene3D } from 'components/Scene3D'
import Grass from './Grass'
import type { JourneyPalette } from './palette'
import { CHEST, FIELD, LOGO_FIELD, STORY, TREES_LANE_END } from './world'

const COUNT = { full: 9500, lite: 1200 }

/** Where the camera goes close enough to see blades of grass, and how much of the grass each gets. */
const PATCHES = [
  { minX: -5, maxX: 9, minZ: 2, maxZ: 5.2, share: 0.3 },
  { minX: 7, maxX: 23, minZ: 2.3, maxZ: 7.5, share: 0.27 },
  { minX: 16.5, maxX: 23, minZ: -4, maxZ: 2.3, share: 0.08 },
  { minX: 19, maxX: 32, minZ: 0.5, maxZ: 10.5, share: 0.25 },
  { minX: 28, maxX: 40, minZ: 4.6, maxZ: 7.4, share: 0.1 },
]

/** Bare soil, signs and buildings. */
const isMeadow = (x: number, z: number): boolean => {
  const onField = x < FIELD.maxX + 1 && z < FIELD.maxZ + 0.5
  const onStory = Math.hypot((x - STORY.x) / 2.1, (z - STORY.z) / 1.3) < 1
  const onSigns = x > TREES_LANE_END.x - 1.4 && x < CHEST.x + 1.5 && z < 4.4
  return !onField && !onStory && !onSigns && z > LOGO_FIELD.z
}

/** From up in the crane a blade is smaller than a pixel. */
const isNear = ({ position }: Camera): boolean => position.y < 16 && position.z > -20

/** Grass along the way, in a wind that picks up while the visitor scrolls. */
const Meadow: React.FC<{ palette: JourneyPalette }> = ({ palette }) => {
  const { quality } = useScene3D()
  return <Grass palette={palette} count={COUNT[quality]} patches={PATCHES} isFree={isMeadow} isVisible={isNear} />
}

export default Meadow
