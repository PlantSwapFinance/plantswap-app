import * as THREE from 'three'
import { COIN_GOLD } from 'components/Effects3D/stage'

const FACE_SIZE = 256
const DARK_GOLD = '#c99429'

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
export const loadLogo = async ([src, ...others]: string[]): Promise<HTMLImageElement | null> => {
  if (!src) return null
  try {
    return await loadImage(src)
  } catch {
    return loadLogo(others)
  }
}

export interface Face {
  texture: THREE.CanvasTexture
  draw: (logo: HTMLImageElement) => void
  /** Back to plain gold. */
  clear: () => void
}

/** A plain gold face, until a logo is drawn on it. */
export const createFace = (): Face => {
  const canvas = document.createElement('canvas')
  canvas.width = FACE_SIZE
  canvas.height = FACE_SIZE
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  const context = canvas.getContext('2d')
  const middle = FACE_SIZE / 2

  const clear = () => {
    if (!context) return
    context.fillStyle = COIN_GOLD
    context.fillRect(0, 0, FACE_SIZE, FACE_SIZE)
    context.strokeStyle = DARK_GOLD
    context.lineWidth = 8
    context.beginPath()
    context.arc(middle, middle, middle * 0.76, 0, Math.PI * 2)
    context.stroke()
    texture.needsUpdate = true
  }
  clear()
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
  return { texture, draw, clear }
}
