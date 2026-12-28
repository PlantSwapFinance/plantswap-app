/* eslint-disable no-param-reassign -- a Move places the copy it is given, as three.js objects are meant to be used */
import React, { useMemo } from 'react'
import Movers, { Move } from 'components/World/valley/Movers'
import { createBird, createButterfly, createPerson, createWateringCan } from 'components/World/valley/figures'
import { cycle, hop, scatter } from 'components/World/valley/motion'
import { mergeParts } from 'views/Home/scene/geometry'
import type { FarmLayout } from './layout'
import type { FarmTowerKind } from './types'

const createFarmer = () => createPerson({ shirt: '#ee6a2c', arm: 'up' })
const createGardener = () =>
  mergeParts([
    createPerson({ shirt: '#9cc02c', kind: 'gardener', arm: 'front' }).rotateY(-Math.PI / 2),
    createWateringCan().rotateZ(0.2).translate(-0.98, 1.2, 0.36),
  ])
const BUTTERFLIES = ['#f2a33a', '#ffffff', '#8fd0ee', '#f6b6cf']

/** The people of the page's header are here too, with a few butterflies and birds. All of it is calm. */
const Residents: React.FC<{ kind: FarmTowerKind; layout: FarmLayout }> = ({ kind, layout }) => {
  const { landmark, backZ, halfWidth, frontZ } = layout
  const isGarden = kind === 'bed' || kind === 'tower'

  const { greet, flutter, circle } = useMemo(() => {
    const move: { greet: Move; flutter: Move; circle: Move } = {
      greet: (copy, _, time) => {
        copy.position.set(
          landmark.x - (isGarden ? 0.2 : 3.7),
          isGarden ? 0 : hop(cycle(time, 5), 0.4, 0.14),
          backZ + 2.7,
        )
        copy.rotation.y = Math.sin(time * 0.6) * 0.15
        copy.rotation.z = Math.sin(time * 1.6) * 0.035
        copy.scale.setScalar(1.05)
      },
      flutter: (copy, i, time) => {
        const t = time * (0.2 + scatter(i) * 0.1) + i * 2.4
        copy.position.set(
          Math.sin(t * 1.3 + i) * halfWidth * 0.8,
          2.1 + Math.sin(t * 3.1 + i) * 0.5 + Math.sin(time * 5 + i) * 0.06,
          (i % 2 ? frontZ : backZ / 2) + Math.cos(t) * 1.2,
        )
        // Wings towards the visitor, banking the way it goes.
        copy.rotation.x = 1.05
        copy.rotation.z = -Math.cos(t * 1.3 + i) * 0.7
        copy.scale.set(0.7 * (0.3 + 0.7 * Math.abs(Math.sin(time * 9 + i * 2))), 0.7, 0.7)
      },
      circle: (copy, i, time) => {
        const angle = time * 0.3 + i * 0.7
        copy.position.set(
          landmark.x - 2 + Math.cos(angle) * 6,
          5.2 + i * 0.35 + Math.sin(time * 0.9 + i * 2) * 0.25,
          backZ - 3 - Math.sin(angle) * 2.5,
        )
        copy.rotation.y = angle + Math.PI / 2
        copy.scale.set(1, 0.55 + 0.6 * Math.abs(Math.sin(time * 6 + i)), 1)
      },
    }
    return move
  }, [landmark, backZ, halfWidth, frontZ, isGarden])

  return (
    <group>
      <Movers key={isGarden ? 'gardener' : 'farmer'} create={isGarden ? createGardener : createFarmer} move={greet} />
      <Movers create={createButterfly} move={flutter} count={4} colors={BUTTERFLIES} />
      <Movers create={createBird} move={circle} count={3} />
    </group>
  )
}

export default Residents
