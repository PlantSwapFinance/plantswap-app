import * as THREE from 'three'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { COIN_GOLD, EffectLights } from 'components/Effects3D/stage'
import useEffectClock from 'components/Effects3D/useEffectClock'
import createCoinGeometry from 'components/Scene3D/createCoinGeometry'
import Scene3D from 'components/Scene3D/Scene3D'
import { Face, createFace, loadLogo } from 'components/Scene3D/coinFace'

const FLIP_SECONDS = 1.2
/** Two full turns, and the half turn that brings the other side up. */
const FLIP_ANGLE = Math.PI * 5
const HOP = 0.45
/** Logos that take longer than this show up on the coin while it moves. */
const LOGO_WAIT_MS = 500

const CAMERA = { position: [0, 0, 7.4] as [number, number, number], fov: 24 }

/** The coin turns over its horizontal axis, so its back is drawn upside down to land upright. */
const createFlipCoinGeometry = (): THREE.BufferGeometry => {
  const geometry = createCoinGeometry()
  const { normal, uv } = geometry.attributes
  for (let i = 0; i < uv.count; i++) {
    if (normal.getZ(i) < -0.5) uv.setXY(i, 1 - uv.getX(i), 1 - uv.getY(i))
  }
  return geometry
}

const easeOut = (t: number) => 1 - (1 - t) ** 3

const FlippingCoin: React.FC<{ front: Face; back: Face; onDone: () => void }> = ({ front, back, onDone }) => {
  const coin = useRef<THREE.Mesh>(null)
  const geometry = useMemo(createFlipCoinGeometry, [])
  useEffect(() => () => geometry.dispose(), [geometry])

  useEffectClock(
    FLIP_SECONDS,
    (time) => {
      if (!coin.current) return
      const progress = Math.min(time / FLIP_SECONDS, 1)
      coin.current.rotation.x = FLIP_ANGLE * easeOut(progress)
      coin.current.position.y = HOP * 4 * progress * (1 - progress)
    },
    onDone,
  )

  return (
    <mesh ref={coin} geometry={geometry}>
      <meshStandardMaterial attach="material-0" color={COIN_GOLD} roughness={0.5} toneMapped={false} />
      <meshStandardMaterial attach="material-1" map={front.texture} roughness={0.5} toneMapped={false} />
      <meshStandardMaterial attach="material-2" map={back.texture} roughness={0.5} toneMapped={false} />
    </mesh>
  )
}

interface SwapCoinFlipSceneProps {
  /** Logo URLs to try, best first. */
  inputLogos: string[]
  outputLogos: string[]
}

const SwapCoinFlipScene: React.FC<SwapCoinFlipSceneProps> = ({ inputLogos, outputLogos }) => {
  const [stage, setStage] = useState<'loading' | 'flipping' | 'landed'>('loading')
  const [front] = useState(createFace)
  const [back] = useState(createFace)
  // The URLs are settled before this scene loads; later changes would restart the flip.
  const [logos] = useState([inputLogos, outputLogos])

  useEffect(() => {
    let mounted = true
    const start = () => {
      if (mounted) setStage((current) => (current === 'loading' ? 'flipping' : current))
    }
    const timer = window.setTimeout(start, LOGO_WAIT_MS)
    const drawn = [front, back].map(async (face, i) => {
      const logo = await loadLogo(logos[i])
      if (logo && mounted) face.draw(logo)
    })
    Promise.all(drawn).then(start)
    return () => {
      mounted = false
      window.clearTimeout(timer)
    }
  }, [front, back, logos])

  return (
    <Scene3D decorative clickThrough paused={stage !== 'flipping'} camera={CAMERA}>
      <EffectLights />
      {stage !== 'loading' && <FlippingCoin front={front} back={back} onDone={() => setStage('landed')} />}
    </Scene3D>
  )
}

export default SwapCoinFlipScene
