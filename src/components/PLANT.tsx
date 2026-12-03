import React, { lazy } from 'react'
import { Scene3DBoundary } from 'components/Scene3D'

// three.js and the coin model load only when the coin is about to scroll into view.
const PlantCoinScene = lazy(() => import('./PlantCoinScene'))

const ARIA_LABEL = 'PLANT token'

// The parent is a shrink-to-fit absolute box, so the coin needs a width of
// its own: 300px is what the bare <canvas> used to give it.
const boxStyle: React.CSSProperties = {
  width: '300px',
  height: '200px',
  top: '-75px',
}

const fallbackStyle: React.CSSProperties = {
  position: 'absolute',
  inset: 0,
  margin: 'auto',
  height: '110px',
  width: 'auto',
}

const Plant: React.FC = () => (
  <Scene3DBoundary
    style={boxStyle}
    fallback={
      <img src="/images/tokens/PLANT.png" alt={ARIA_LABEL} style={fallbackStyle} loading="lazy" decoding="async" />
    }
  >
    <PlantCoinScene ariaLabel={ARIA_LABEL} />
  </Scene3DBoundary>
)

export default Plant
