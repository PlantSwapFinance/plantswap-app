import React from 'react'
import Scene3D from 'components/Scene3D/Scene3D'
import DissolvingCoin from './DissolvingCoin'
import { EffectLights, PIXEL_CAMERA } from './stage'

const COIN_RADIUS = 16

const BurnDissolveScene: React.FC<{ onDone: () => void }> = ({ onDone }) => (
  <Scene3D decorative clickThrough orthographic camera={PIXEL_CAMERA}>
    <EffectLights />
    <DissolvingCoin radius={COIN_RADIUS} onDone={onDone} />
  </Scene3D>
)

export default BurnDissolveScene
