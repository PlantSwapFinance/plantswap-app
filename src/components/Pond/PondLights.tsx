import React from 'react'
import { getPalette } from 'views/Home/scene/palette'

/** The sky and the sun over every pond. */
const PondLights: React.FC<{ isDark: boolean }> = ({ isDark }) => {
  const palette = getPalette(isDark)
  return (
    <>
      <hemisphereLight
        args={[palette.hemisphereSky, palette.hemisphereGround]}
        intensity={palette.hemisphereIntensity}
      />
      <directionalLight position={[-4, 8, 5]} color={palette.sun} intensity={palette.sunIntensity} />
    </>
  )
}

export default PondLights
