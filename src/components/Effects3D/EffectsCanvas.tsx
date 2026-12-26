import React, { useEffect, useState } from 'react'
import { useThree } from '@react-three/fiber'
import Scene3D from 'components/Scene3D/Scene3D'
import CoinBurst from './CoinBurst'
import DissolvingCoin from './DissolvingCoin'
import LeafRing from './LeafRing'
import { isStale } from './effectsQueue'
import { EffectLights, PIXEL_CAMERA } from './stage'
import type { Point } from './burst'
import type { Effect, EffectOrigin } from './types'

const BURNING_COIN_RADIUS = 22

const PlayingEffect: React.FC<{ effect: Effect; onDone: (id: number) => void }> = ({ effect, onDone }) => {
  const size = useThree((state) => state.size)
  const toScene = ({ left, top, width, height }: EffectOrigin): Point => ({
    x: left + width / 2 - size.width / 2,
    y: size.height / 2 - top - height / 2,
  })
  // Where it starts is settled once: resizing the window does not move an effect that is playing.
  const [start] = useState(() => toScene(effect.request.origin))
  const [stale] = useState(() => isStale(effect, performance.now()))
  const finish = () => onDone(effect.id)

  // The first effect waits for its code to load, which can take too long.
  useEffect(() => {
    if (stale) onDone(effect.id)
  }, [stale, onDone, effect.id])
  if (stale) return null

  switch (effect.type) {
    case 'harvest':
      return (
        <CoinBurst
          start={start}
          toScene={toScene}
          amount={effect.request.amount}
          token={effect.request.token}
          onDone={finish}
        />
      )
    case 'celebration':
      return <CoinBurst start={start} toScene={toScene} party onDone={finish} />
    case 'burn':
      return (
        <group position={[start.x, start.y, 0]}>
          <DissolvingCoin radius={BURNING_COIN_RADIUS} onDone={finish} />
        </group>
      )
    default:
      return <LeafRing start={start} scale={effect.request.scale} onDone={finish} />
  }
}

interface EffectsCanvasProps {
  effects: Effect[]
  onDone: (id: number) => void
}

/** The canvas all page-wide effects share. It draws only while one of them plays. */
const EffectsCanvas: React.FC<EffectsCanvasProps> = ({ effects, onDone }) => (
  <Scene3D decorative clickThrough paused={effects.length === 0} orthographic camera={PIXEL_CAMERA}>
    <EffectLights />
    {effects.map((effect) => (
      <PlayingEffect key={effect.id} effect={effect} onDone={onDone} />
    ))}
  </Scene3D>
)

export default EffectsCanvas
