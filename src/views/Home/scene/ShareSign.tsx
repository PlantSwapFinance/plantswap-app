import * as THREE from 'three'
import React, { useEffect, useMemo } from 'react'
import { ThreeElements } from '@react-three/fiber'
import { PAINTED, mergeParts, paint } from './geometry'

const TEXTURE_WIDTH = 384
const TEXTURE_HEIGHT = 224
const BOARD_WIDTH = 1.9
const BOARD_HEIGHT = 1.1
const BOARD_Y = 0.78
const FONT = 'Kanit, sans-serif'

const draw = (canvas: HTMLCanvasElement, share: string, label: string, color: string) => {
  const context = canvas.getContext('2d')
  if (!context) return
  context.fillStyle = '#fffaf0'
  context.fillRect(0, 0, TEXTURE_WIDTH, TEXTURE_HEIGHT)
  context.fillStyle = color
  context.fillRect(0, TEXTURE_HEIGHT - 74, TEXTURE_WIDTH, 74)
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillStyle = '#4d2419'
  context.font = `600 128px ${FONT}`
  context.fillText(share, TEXTURE_WIDTH / 2, 80)
  context.fillStyle = '#ffffff'
  let size = 50
  do {
    context.font = `600 ${size}px ${FONT}`
    size -= 2
  } while (size > 20 && context.measureText(label).width > TEXTURE_WIDTH - 32)
  context.fillText(label, TEXTURE_WIDTH / 2, TEXTURE_HEIGHT - 35)
}

interface ShareSignProps {
  share: string
  label: string
  color: string
}

/** A small wooden sign with a percentage. Drawn on a canvas, so there is no font to download. */
const ShareSign: React.FC<ShareSignProps & ThreeElements['group']> = ({ share, label, color, ...props }) => {
  const stand = useMemo(
    () =>
      mergeParts([
        paint(new THREE.BoxGeometry(0.14, 1, 0.1), '#8a5a3a', { position: [0, 0.3, -0.1] }),
        paint(new THREE.BoxGeometry(BOARD_WIDTH + 0.16, BOARD_HEIGHT + 0.16, 0.12), '#a8713d', {
          position: [0, BOARD_Y, -0.02],
        }),
      ]),
    [],
  )
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = TEXTURE_WIDTH
    canvas.height = TEXTURE_HEIGHT
    const canvasTexture = new THREE.CanvasTexture(canvas)
    canvasTexture.colorSpace = THREE.SRGBColorSpace
    canvasTexture.anisotropy = 4
    return canvasTexture
  }, [])
  useEffect(
    () => () => {
      stand.dispose()
      texture.dispose()
    },
    [stand, texture],
  )

  useEffect(() => {
    let current = true
    const update = () => {
      if (!current) return
      draw(texture.image as HTMLCanvasElement, share, label, color)
      texture.needsUpdate = true
    }
    update()
    // The page's font may still be loading: draw again once it is there.
    document.fonts?.load(`600 64px ${FONT}`).then(update, () => {})
    return () => {
      current = false
    }
  }, [texture, share, label, color])

  return (
    <group {...props}>
      <mesh geometry={stand} castShadow>
        <meshLambertMaterial {...PAINTED} />
      </mesh>
      <mesh position={[0, BOARD_Y, 0.05]}>
        <planeGeometry args={[BOARD_WIDTH, BOARD_HEIGHT]} />
        {/* Unlit, so the numbers read the same in both themes. */}
        <meshBasicMaterial map={texture} toneMapped={false} fog={false} />
      </mesh>
    </group>
  )
}

export default ShareSign
