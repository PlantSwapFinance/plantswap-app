import * as THREE from 'three'
import { RefObject } from 'react'
import { getWaterHeight } from './pondGeometry'
import { MAX_DROPS } from './pondModel'
import { PondMotion, getDropPosition } from './pondMotion'
import { setInstance } from './sceneTools'

/** Height of the coin's middle over the water while it hangs there, without its own radius. */
const HANG_HEIGHT = 0.95

/** Draws the coin on its way into the pond. */
export const placeCoin = (
  ref: RefObject<THREE.Mesh | null>,
  { radius, coinRadius, coinHeight, coinTurn }: PondMotion,
  surface: number,
) => {
  const coin = ref.current
  if (!coin) return
  coin.visible = coinRadius > 0.01
  coin.scale.setScalar(Math.max(coinRadius, 0.001))
  // The full height is where a full pond would hold it, so a falling water level leaves the coin where it is.
  const hanging = getWaterHeight(1, radius) + HANG_HEIGHT + coinRadius
  coin.position.y = coinHeight > 0 ? surface + (hanging - surface) * coinHeight : surface + coinHeight * 1.6
  coin.rotation.set(-0.3 + coinTurn * Math.PI * 2, 0.35, 0)
}

/** Draws the drops the coin throws up when it lands. */
export const placeDrops = (
  ref: RefObject<THREE.InstancedMesh | null>,
  { splash, coinRadius }: PondMotion,
  surface: number,
) => {
  const drops = ref.current
  if (!drops) return
  drops.visible = splash !== null
  if (!splash) return
  for (let i = 0; i < MAX_DROPS; i++) {
    const [x, y, z] = getDropPosition(i, splash, coinRadius)
    const shown = i < splash.drops && y > -0.1
    setInstance(drops, i, [x, surface + y, z], shown ? 0.035 + 0.03 * ((i * 7) % 5) * 0.4 : 0)
  }
  drops.instanceMatrix.needsUpdate = true
}
