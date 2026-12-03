import * as THREE from 'three'
import { useEffect, useMemo } from 'react'
import { useThree } from '@react-three/fiber'
import { FarmToken } from './types'

const SIZE = 256
/** Colour of the coin's edge, and of its faces until the logo has loaded. */
const COIN_COLOR = '#e8b84a'

interface CoinTexture {
  texture: THREE.CanvasTexture
  /** Resolves once the logo is drawn, or failed to load. */
  ready: Promise<void>
}

const cache = new Map<string, CoinTexture>()

const drawPlaceholder = (canvas: HTMLCanvasElement, symbol: string) => {
  const context = canvas.getContext('2d')
  if (!context) return
  context.fillStyle = COIN_COLOR
  context.fillRect(0, 0, SIZE, SIZE)
  context.fillStyle = '#7a5a12'
  context.font = `bold ${symbol.length > 4 ? 52 : 68}px sans-serif`
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillText(symbol, SIZE / 2, SIZE / 2)
}

/**
 * One texture per token, drawn from the logo the app already serves for it.
 * The coin shows the token symbol until the logo arrives, and keeps it when
 * the logo is missing, so any token in the config gets a coin.
 */
const getCoinTexture = (token: FarmToken): CoinTexture => {
  const cached = cache.get(token.key)
  if (cached) {
    return cached
  }

  const canvas = document.createElement('canvas')
  canvas.width = SIZE
  canvas.height = SIZE
  const context = canvas.getContext('2d')
  drawPlaceholder(canvas, token.symbol)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4

  const ready = new Promise<void>((resolve) => {
    const image = new Image()
    image.decoding = 'async'
    image.onload = () => {
      if (context) {
        context.fillStyle = COIN_COLOR
        context.fillRect(0, 0, SIZE, SIZE)
        context.drawImage(image, 0, 0, SIZE, SIZE)
        texture.needsUpdate = true
      }
      resolve()
    }
    image.onerror = () => resolve()
    image.src = token.imageUrl
  })

  const entry = { texture, ready }
  cache.set(token.key, entry)
  return entry
}

/**
 * Coin textures for the given tokens, keyed by `token.key`. Textures are
 * shared for the lifetime of the page: token logos are tiny and reused every
 * time the farm view is opened.
 */
const useTokenTextures = (tokens: FarmToken[]): Map<string, THREE.Texture> => {
  const invalidate = useThree((state) => state.invalidate)
  const signature = tokens.map((token) => token.key).join('|')

  const entries = useMemo(
    () => tokens.map((token) => [token.key, getCoinTexture(token)] as const),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [signature],
  )

  useEffect(() => {
    let cancelled = false
    // A scene rendering on demand (reduced motion) needs a new frame once a logo is drawn.
    entries.forEach(([, { ready }]) => {
      ready.then(() => {
        if (!cancelled) invalidate()
      })
    })
    return () => {
      cancelled = true
    }
  }, [entries, invalidate])

  return useMemo(() => new Map(entries.map(([key, { texture }]) => [key, texture])), [entries])
}

export default useTokenTextures
