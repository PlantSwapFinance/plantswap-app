import * as THREE from 'three'
import { loadLogo } from 'views/Swap/components/coinFace'

const FACE_SIZE = 512
const BOARD = '#fff4dc'
/** The leaves and the stem reach the edges of the file: this keeps them clear of the wooden rim. */
const LOGO_SHARE = 0.68

/** The board of the sign, with the logo of the project once `onReady` is called. Plain if it cannot load. */
export const createSignFace = (onReady: () => void): THREE.CanvasTexture => {
  const canvas = document.createElement('canvas')
  canvas.width = FACE_SIZE
  canvas.height = FACE_SIZE
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  const context = canvas.getContext('2d')
  if (!context) return texture
  context.fillStyle = BOARD
  context.fillRect(0, 0, FACE_SIZE, FACE_SIZE)
  loadLogo(['/icon.svg']).then((logo) => {
    if (!logo) return
    const size = FACE_SIZE * LOGO_SHARE
    const start = (FACE_SIZE - size) / 2
    // The mark leans to the left of its file, and is heavier at the top.
    context.drawImage(logo, start + size * 0.03, start, size, size)
    texture.needsUpdate = true
    onReady()
  })
  return texture
}
