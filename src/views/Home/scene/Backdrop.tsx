import React from 'react'
import Ground from './Ground'
import Hills from './Hills'
import type { JourneyPalette } from './palette'
import Sky from './Sky'
import Sunlight from './Sunlight'

const CENTER_X = 18

/** Where the fog starts and where it hides everything. */
export const FOG = { near: 15, far: 46 }

/** Sky, fog, ground and light: what every stop has in common. */
const Backdrop: React.FC<{ palette: JourneyPalette }> = ({ palette }) => (
  <>
    <fog attach="fog" args={[palette.horizon, FOG.near, FOG.far]} />
    <Sky palette={palette} />
    <Hills palette={palette} />
    <Ground palette={palette} size={[180, 160]} position={[CENTER_X, 0, -10]} />
    <Sunlight palette={palette} />
  </>
)

export default Backdrop
