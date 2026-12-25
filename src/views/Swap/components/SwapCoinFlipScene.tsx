import * as THREE from 'three'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { COIN_GOLD, EffectLights } from 'components/Effects3D/stage'
import useEffectClock from 'components/Effects3D/useEffectClock'
import createCoinGeometry from 'components/Scene3D/createCoinGeometry'
import Scene3D from 'components/Scene3D/Scene3D'

const FLIP_SECONDS = 1.2
/** Two full turns, and the half turn that brings the other side up. */
const FLIP_ANGLE = Math.PI * 5
const HOP = 0.45
/** Logos that take longer than this show up on the coin while it moves. */
const LOGO_WAIT_MS = 500

const FACE_SIZE = 256
const DARK_GOLD = '#c99429'
const CAMERA = { position: [0, 0, 7.4] as [number, number, number], fov: 24 }

const loadImage = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image()
    // Without this a logo from another host could be shown, but not used as a texture.
    image.crossOrigin = 'anonymous'
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error(`Could not load ${src}`))
    image.src = src
  })

/** The first logo that loads. Hosts that send no CORS headers count as failed. */
const loadLogo = async ([src, ...others]: string[]): Promise<HTMLImageElement | null> => {
  if (!src) return null
  try {
    return await loadImage(src)
  } catch {
    return loadLogo(others)
  }
}

interface Face {
  texture: THREE.CanvasTexture
  draw: (logo: HTMLImageElement) => void
}

/** A plain gold face, until a logo is drawn on it. */
const createFace = (): Face => {
  const canvas = document.createElement('canvas')
  canvas.width = FACE_SIZE
  canvas.height = FACE_SIZE
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  const context = canvas.getContext('2d')
  const middle = FACE_SIZE / 2

  if (context) {
    context.fillStyle = COIN_GOLD
    context.fillRect(0, 0, FACE_SIZE, FACE_SIZE)
    context.strokeStyle = DARK_GOLD
    context.lineWidth = 8
    context.beginPath()
    context.arc(middle, middle, middle * 0.76, 0, Math.PI * 2)
    context.stroke()
  }
  const draw = (logo: HTMLImageElement) => {
    if (!context) return
    const radius = middle * 0.88
    context.fillStyle = COIN_GOLD
    context.fillRect(0, 0, FACE_SIZE, FACE_SIZE)
    context.save()
    context.beginPath()
    context.arc(middle, middle, radius, 0, Math.PI * 2)
    context.clip()
    context.drawImage(logo, middle - radius, middle - radius, radius * 2, radius * 2)
    context.restore()
    texture.needsUpdate = true
  }
  return { texture, draw }
}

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
