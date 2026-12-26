import * as THREE from 'three'
import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  LOGO_COLORS,
  LOGO_LINES,
  LOGO_LINE_WIDTH,
  LOGO_SIZE,
  LogoSpot,
  flatten,
  getLogoSpots,
  toUnit,
} from 'components/Brand/logoGeometry'
import { useScene3D } from 'components/Scene3D'
import { createRandom, getForestSpots } from '../forestLayout'
import { PAINTED, createLeafParts, createLeafTreeGeometry, mergeParts, paint } from '../geometry'
import { getFieldGrowth, getFieldLines } from '../journeyMap'
import { useJourneyState } from '../journeyState'
import type { JourneyPalette } from '../palette'
import { LOGO_FIELD } from '../world'

/** Between two plants, in units of the logo. */
const SPACING = { full: 7.4, lite: 10.5 }
/** How much of the whole planting one plant takes to come up. */
const GROW_SHARE = 0.12
const SWAY = 0.07

/** A place in the logo (-0.5 to 0.5, y up) as a place on the ground. Stretched, as the camera sees it at a slant. */
const toGround = (x: number, y: number): [number, number] => [
  LOGO_FIELD.x + x * LOGO_FIELD.size,
  LOGO_FIELD.z - y * LOGO_FIELD.size * LOGO_FIELD.stretch,
]

/** The foot of the stem, where the logo starts to grow, and the reach from there to the tips of its leaves. */
const FOOT = toUnit([238.7, 512])
const REACH = 1.02
const getOrder = (x: number, y: number): number => Math.min(Math.hypot(x - FOOT[0], y - FOOT[1]) / REACH, 1)

const SOIL_PARTS = 3

/**
 * The lines of the logo as low ridges of soil. Their pieces are sorted by
 * their way from the foot of the stem, so drawing the first few of them draws
 * a logo that is still growing.
 */
const createSoil = (): THREE.BufferGeometry => {
  const width = (LOGO_LINE_WIDTH / LOGO_SIZE) * LOGO_FIELD.size
  const pieces: { order: number; corners: number[] }[] = []
  LOGO_LINES.forEach((path) => {
    const points = flatten(path, 26).map((point) => {
      const [x, y] = toUnit(point)
      return { order: getOrder(x, y), ground: toGround(x, y) }
    })
    // Curves that start straight repeat their first point.
    const way = points.filter(
      ({ ground }, i) =>
        i === 0 || Math.hypot(ground[0] - points[i - 1].ground[0], ground[1] - points[i - 1].ground[1]) > 0.001,
    )
    const profiles = way.map(({ ground }, i) => {
      const before = way[Math.max(i - 1, 0)].ground
      const after = way[Math.min(i + 1, way.length - 1)].ground
      const length = Math.hypot(after[0] - before[0], after[1] - before[1])
      const side = [-(after[1] - before[1]) / length, (after[0] - before[0]) / length]
      return Array.from({ length: SOIL_PARTS + 1 }, (_, part) => {
        const across = part / SOIL_PARTS - 0.5
        const height = 0.05 + 0.2 * (1 - (across * 2) ** 2)
        return [ground[0] + side[0] * across * width, height, ground[1] + side[1] * across * width]
      })
    })
    for (let i = 1; i < profiles.length; i++) {
      const corners: number[] = []
      for (let part = 0; part < SOIL_PARTS; part++) {
        const [a, b] = [profiles[i - 1][part], profiles[i - 1][part + 1]]
        const [c, d] = [profiles[i][part + 1], profiles[i][part]]
        corners.push(...a, ...b, ...c, ...a, ...c, ...d)
      }
      pieces.push({ order: way[i].order, corners })
    }
  })
  pieces.sort((a, b) => a.order - b.order)
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      pieces.flatMap(({ corners }) => corners),
      3,
    ),
  )
  geometry.computeVertexNormals()
  // Whichever way a line runs, its ridge is lit from above.
  const { normal } = geometry.attributes
  for (let i = 0; i < normal.count; i++) {
    if (normal.getY(i) < 0) normal.setXYZ(i, -normal.getX(i), -normal.getY(i), -normal.getZ(i))
  }
  return geometry
}

const SOIL_PIECE = SOIL_PARTS * 6

/** A rosette of four leaves that reads from above. White, for each plant to take its half's green. */
const createPlant = (): THREE.BufferGeometry =>
  mergeParts([
    ...[0, 1, 2, 3].flatMap((i) =>
      createLeafParts(0.4, 0.27, 2, { rotation: [-1.02 - (i % 2) * 0.16, 0, 0] }).map((half, side) =>
        // The two greens become two shades.
        paint(half.rotateY((i / 4) * Math.PI * 2), side === 0 ? '#ffffff' : '#c9c9c9'),
      ),
    ),
  ])

const dummy = new THREE.Object3D()

interface FieldPlant extends LogoSpot {
  ground: [number, number]
  order: number
  yaw: number
  size: number
}

const createPlants = (spacing: number): FieldPlant[] => {
  const random = createRandom(29)
  return getLogoSpots(spacing).map((spot) => {
    const ground = toGround(spot.x, spot.y)
    return {
      ...spot,
      ground: [ground[0] + (random() - 0.5) * 0.09, ground[1] + (random() - 0.5) * 0.09],
      order: getOrder(spot.x, spot.y),
      yaw: random() * Math.PI,
      size: (spacing / SPACING.full) * (0.92 + random() * 0.28),
    }
  })
}

/** Rises above its size for a moment, and settles. */
const pop = (x: number): number => (x >= 1 ? 1 : x * (1 + 1.1 * Math.sin(x * Math.PI)))

/** Half the sides of the mown plot around the logo. */
const PLOT = { x: 12.4, z: 14.2, corner: 2.2, stripe: 1.55 }

const PLOT_VERTEX = /* glsl */ `
  varying vec2 vPlace;
  #include <fog_pars_vertex>
  void main() {
    vPlace = position.xz;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`

/** Stripes of a mower, with soft edges and round corners. */
const PLOT_FRAGMENT = /* glsl */ `
  uniform vec4 uPlot;
  uniform vec3 uLight;
  uniform vec3 uDark;
  varying vec2 vPlace;
  #include <fog_pars_fragment>
  void main() {
    vec2 beyond = abs(vPlace) - uPlot.xy + uPlot.z;
    float edge = length(max(beyond, 0.0)) + min(max(beyond.x, beyond.y), 0.0) - uPlot.z;
    float stripe = smoothstep(-0.12, 0.12, sin((vPlace.x + vPlace.y * 0.35) * 3.14159 / uPlot.w));
    gl_FragColor = vec4(mix(uDark, uLight, stripe), 0.5 * (1.0 - smoothstep(-0.5, 0.0, edge)));
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`

const Plot: React.FC<{ palette: JourneyPalette }> = ({ palette }) => {
  const uniforms = useMemo(
    () => ({
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      uPlot: { value: new THREE.Vector4(PLOT.x, PLOT.z, PLOT.corner, PLOT.stripe) },
      uLight: { value: new THREE.Color(palette.stripes[0]) },
      uDark: { value: new THREE.Color(palette.stripes[1]) },
    }),
    [palette],
  )
  const geometry = useMemo(() => new THREE.PlaneGeometry(PLOT.x * 2, PLOT.z * 2).rotateX(-Math.PI / 2), [])
  useEffect(() => () => geometry.dispose(), [geometry])
  return (
    <mesh geometry={geometry} position={[LOGO_FIELD.x, 0.015, LOGO_FIELD.z]}>
      <shaderMaterial
        key={palette.stripes[0]}
        uniforms={uniforms}
        vertexShader={PLOT_VERTEX}
        fragmentShader={PLOT_FRAGMENT}
        transparent
        depthWrite={false}
        fog
      />
    </mesh>
  )
}

const TREE_COUNT = 78
const TREE_SPOTS = getForestSpots(
  TREE_COUNT,
  {
    minX: LOGO_FIELD.x - 34,
    maxX: LOGO_FIELD.x + 21,
    minZ: LOGO_FIELD.z - 21,
    maxZ: LOGO_FIELD.z + 19,
    isFree: (x, z) => Math.abs(x - LOGO_FIELD.x) > PLOT.x + 1 || Math.abs(z - LOGO_FIELD.z) > PLOT.z + 1,
  },
  1.7,
  17,
)

/** The woods around the plot, which show how large it is. */
const Woods: React.FC = () => {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const geometry = useMemo(createLeafTreeGeometry, [])
  useEffect(() => () => geometry.dispose(), [geometry])
  useLayoutEffect(() => {
    if (!mesh.current) return
    const random = createRandom(5)
    TREE_SPOTS.forEach(({ x, z }, i) => {
      dummy.position.set(x, 0, z)
      dummy.rotation.set(0, random() * Math.PI * 2, 0)
      dummy.scale.setScalar(1.1 + random() * 0.8)
      dummy.updateMatrix()
      mesh.current?.setMatrixAt(i, dummy.matrix)
    })
    mesh.current.instanceMatrix.needsUpdate = true
  }, [])
  return (
    <instancedMesh ref={mesh} args={[geometry, undefined, TREE_COUNT]} frustumCulled={false} castShadow receiveShadow>
      <meshLambertMaterial {...PAINTED} />
    </instancedMesh>
  )
}

/** The last stop, seen from above: a field whose plants come up as the PlantSwap logo. */
const LogoFieldStop: React.FC<{ palette: JourneyPalette }> = ({ palette }) => {
  const journey = useJourneyState()
  const { quality } = useScene3D()
  const mesh = useRef<THREE.InstancedMesh>(null)
  const plants = useMemo(() => createPlants(SPACING[quality]), [quality])
  const plant = useMemo(createPlant, [])
  const soil = useMemo(createSoil, [])
  useEffect(
    () => () => {
      plant.dispose()
      soil.dispose()
    },
    [plant, soil],
  )

  useLayoutEffect(() => {
    if (!mesh.current) return
    const greens = { light: new THREE.Color(LOGO_COLORS.light), dark: new THREE.Color(LOGO_COLORS.dark) }
    // Further apart than on the screen of the logo: the meadow around them is green too.
    greens.light.offsetHSL(-0.015, 0.08, 0.06)
    greens.dark.offsetHSL(0.015, 0.06, -0.1)
    plants.forEach(({ tone }, i) => mesh.current?.setColorAt(i, greens[tone]))
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true
  }, [plants])

  useFrame(() => {
    const pieces = soil.attributes.position.count / SOIL_PIECE
    soil.setDrawRange(0, Math.round(pieces * getFieldLines(journey.progress)) * SOIL_PIECE)
    if (!mesh.current) return
    const planted = getFieldGrowth(journey.progress) * (1 + GROW_SHARE)
    const { time } = journey
    plants.forEach(({ ground, order, yaw, size }, i) => {
      const grown = pop(Math.min(Math.max((planted - order) / GROW_SHARE, 0), 1))
      // A breeze that crosses the field as one wave.
      const wave = Math.sin(time * 1.5 - ground[0] * 0.55 + ground[1] * 0.3) * SWAY
      dummy.position.set(ground[0], 0.04, ground[1])
      dummy.rotation.set(wave, yaw, wave * 0.8)
      dummy.scale.setScalar(size * grown)
      dummy.updateMatrix()
      mesh.current?.setMatrixAt(i, dummy.matrix)
    })
    mesh.current.instanceMatrix.needsUpdate = true
  })

  return (
    <>
      <Plot palette={palette} />
      <Woods />
      <mesh geometry={soil} frustumCulled={false} receiveShadow>
        <meshLambertMaterial color={palette.soil} side={THREE.DoubleSide} />
      </mesh>
      <instancedMesh
        key={plants.length}
        ref={mesh}
        args={[plant, undefined, plants.length]}
        frustumCulled={false}
        castShadow
        receiveShadow
      >
        <meshLambertMaterial {...PAINTED} />
      </instancedMesh>
    </>
  )
}

export default LogoFieldStop
