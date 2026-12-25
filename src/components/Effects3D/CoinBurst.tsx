import * as THREE from 'three'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useThree } from '@react-three/fiber'
import { toFarmToken } from 'components/FarmView/helpers'
import useTokenTextures from 'components/FarmView/useTokenTextures'
import { useScene3D } from 'components/Scene3D'
import createCoinGeometry from 'components/Scene3D/createCoinGeometry'
import tokens from 'config/constants/tokens'
import type { Token } from 'config/constants/types'
import { BURST_SECONDS, createBurst, getCoinCount, hasLanded, Point, stepBurst } from './burst'
import { COIN_GOLD } from './stage'
import useEffectClock from './useEffectClock'
import { getWalletButtonBox, pulseWalletButton } from './walletButton'
import type { EffectOrigin } from './types'

const STEP = 1 / 120
const COIN_RADIUS = { full: 17, lite: 13 }
const LITE_MAX_COINS = 20
const PARTY_COINS = 40
const PARTY_COLORS = ['#ffc93c', '#5fc24a', '#ff7a59', '#4fb8e8', '#b07cf0', '#ff8fc0']

const dummy = new THREE.Object3D()

interface CoinBurstProps {
  start: Point
  toScene: (box: EffectOrigin) => Point
  /** Whole tokens harvested. */
  amount?: number
  token?: Token
  /** Bright plain coins instead of a token's. */
  party?: boolean
  onDone: () => void
}

/** Coins fly up from the button, bounce off the bottom of the page and end in the wallet button. */
const CoinBurst: React.FC<CoinBurstProps> = ({
  start,
  toScene,
  amount,
  token = tokens.plant,
  party = false,
  onDone,
}) => {
  const { quality } = useScene3D()
  const size = useThree((state) => state.size)
  const mesh = useRef<THREE.InstancedMesh>(null)
  const pulsed = useRef(false)
  const leftover = useRef(0)

  const geometry = useMemo(createCoinGeometry, [])
  useEffect(() => () => geometry.dispose(), [geometry])
  const coinTokens = useMemo(() => [toFarmToken(token)], [token])
  const texture = useTokenTextures(coinTokens).get(coinTokens[0].key)

  const [burst] = useState(() => {
    const count = party ? PARTY_COINS : getCoinCount(amount)
    return createBurst(start, size, quality === 'lite' ? Math.min(count, LITE_MAX_COINS) : count, COIN_RADIUS[quality])
  })
  const colors = useMemo(() => {
    if (!party) return undefined
    const color = new THREE.Color()
    const values = burst.coins.flatMap((_, i) => color.set(PARTY_COLORS[i % PARTY_COLORS.length]).toArray())
    return new Float32Array(values)
  }, [party, burst])

  useEffectClock(
    BURST_SECONDS,
    (_, delta) => {
      if (!mesh.current) return
      // Read on every frame: the top bar slides in and out as the page scrolls.
      const wallet = toScene(getWalletButtonBox())
      leftover.current += delta
      while (leftover.current >= STEP) {
        stepBurst(burst, STEP, wallet)
        leftover.current -= STEP
      }
      burst.coins.forEach((coin, i) => {
        dummy.position.set(coin.x, coin.y, coin.z)
        dummy.rotation.set(coin.tilt, coin.spin, 0)
        dummy.scale.setScalar(coin.radius * coin.scale)
        dummy.updateMatrix()
        mesh.current.setMatrixAt(i, dummy.matrix)
      })
      mesh.current.instanceMatrix.needsUpdate = true
      if (!pulsed.current && hasLanded(burst)) {
        pulsed.current = true
        pulseWalletButton()
      }
    },
    onDone,
  )

  return (
    <instancedMesh ref={mesh} args={[geometry, undefined, burst.coins.length]} frustumCulled={false}>
      {party ? (
        <meshStandardMaterial roughness={0.5} toneMapped={false} />
      ) : (
        <>
          <meshStandardMaterial attach="material-0" color={COIN_GOLD} roughness={0.5} toneMapped={false} />
          <meshStandardMaterial attach="material-1" map={texture} roughness={0.5} toneMapped={false} />
          <meshStandardMaterial attach="material-2" map={texture} roughness={0.5} toneMapped={false} />
        </>
      )}
      {colors && <instancedBufferAttribute attach="instanceColor" args={[colors, 3]} />}
    </instancedMesh>
  )
}

export default CoinBurst
