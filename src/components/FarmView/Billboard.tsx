import * as THREE from 'three'
import React, { useEffect, useMemo, useState } from 'react'
import { ThreeElements, useThree } from '@react-three/fiber'
import { useScene3D } from 'components/Scene3D'
import { FarmStat } from './types'

const CANVAS_WIDTH = 512
const CANVAS_HEIGHT = 256
const PANEL_WIDTH = 3.8
const PANEL_HEIGHT = 1.95
/** High enough to be read over the plots and their labels. */
const POST_HEIGHT = 4.9
const CYCLE_MS = 4000

/** The largest font, up to `size`, at which `text` fits in `maxWidth`. */
const fitFont = (context: CanvasRenderingContext2D, text: string, weight: string, size: number, maxWidth: number) => {
  const probe = context
  let fontSize = size
  probe.font = `${weight} ${fontSize}px Kanit, sans-serif`
  while (fontSize > 16 && probe.measureText(text).width > maxWidth) {
    fontSize -= 4
    probe.font = `${weight} ${fontSize}px Kanit, sans-serif`
  }
  return probe.font
}

const draw = (canvas: HTMLCanvasElement, stat: FarmStat | undefined) => {
  const context = canvas.getContext('2d')
  if (!context) return
  context.fillStyle = '#f6efdf'
  context.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
  if (!stat) return
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillStyle = '#2f7d42'
  context.font = fitFont(context, stat.label.toUpperCase(), '600', 34, CANVAS_WIDTH - 48)
  context.fillText(stat.label.toUpperCase(), CANVAS_WIDTH / 2, 70)
  context.fillStyle = '#4a2a1b'
  context.font = fitFont(context, stat.value, 'bold', 96, CANVAS_WIDTH - 48)
  context.fillText(stat.value, CANVAS_WIDTH / 2, 160)
}

interface BillboardProps {
  /** Shown one at a time. With reduced motion only the first is shown. */
  stats: FarmStat[]
  /** Tints the panel. */
  light?: string
}

/**
 * A billboard on two posts that cycles through a few live numbers. The
 * numbers are drawn on a canvas used as a texture, so there is no font or
 * model to download.
 */
const Billboard: React.FC<BillboardProps & ThreeElements['group']> = ({ stats, light = '#ffffff', ...props }) => {
  const { reducedMotion } = useScene3D()
  const invalidate = useThree((state) => state.invalidate)
  const [index, setIndex] = useState(0)

  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = CANVAS_WIDTH
    canvas.height = CANVAS_HEIGHT
    const canvasTexture = new THREE.CanvasTexture(canvas)
    canvasTexture.colorSpace = THREE.SRGBColorSpace
    canvasTexture.anisotropy = 4
    return canvasTexture
  }, [])
  useEffect(() => () => texture.dispose(), [texture])

  useEffect(() => {
    if (reducedMotion || stats.length < 2) return undefined
    const timer = window.setInterval(() => setIndex((current) => current + 1), CYCLE_MS)
    return () => window.clearInterval(timer)
  }, [reducedMotion, stats.length])

  const stat = stats.length > 0 ? stats[reducedMotion ? 0 : index % stats.length] : undefined
  const label = stat?.label
  const value = stat?.value
  useEffect(() => {
    draw(texture.image as HTMLCanvasElement, label && value ? { label, value } : undefined)
    texture.needsUpdate = true
    invalidate()
  }, [texture, label, value, invalidate])

  const panelY = POST_HEIGHT + PANEL_HEIGHT / 2 - 0.3

  return (
    <group {...props}>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (PANEL_WIDTH / 2 - 0.5), POST_HEIGHT / 2, -0.12]} castShadow>
          <boxGeometry args={[0.2, POST_HEIGHT, 0.2]} />
          <meshStandardMaterial color="#8d6240" roughness={0.9} />
        </mesh>
      ))}
      <mesh position={[0, panelY, 0]} castShadow>
        <boxGeometry args={[PANEL_WIDTH, PANEL_HEIGHT, 0.18]} />
        <meshStandardMaterial color="#b98a5a" roughness={0.85} />
      </mesh>
      <mesh position={[0, panelY, 0.095]}>
        <planeGeometry args={[PANEL_WIDTH - 0.3, PANEL_HEIGHT - 0.3]} />
        {/* Unlit, so the numbers stay readable whatever the lighting. */}
        <meshBasicMaterial map={texture} color={light} toneMapped={false} />
      </mesh>
    </group>
  )
}

export default Billboard
