import React from 'react'

/** The rim of every coin, whatever its token. */
export const COIN_GOLD = '#f0b429'

/** For an orthographic canvas: one unit is one CSS pixel, so a box measured in the DOM is a place in the scene. */
export const PIXEL_CAMERA = { position: [0, 0, 1000] as [number, number, number], near: 1, far: 2000, zoom: 1 }

/** Bright enough for the logos to keep their own colours. Materials turn tone mapping off for the same reason. */
export const EffectLights: React.FC = () => (
  <>
    <ambientLight intensity={2.1} />
    <directionalLight intensity={1.5} position={[-300, 500, 800]} />
  </>
)
