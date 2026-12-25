import * as THREE from 'three'

const NOISE = /* glsl */ `
  float hash(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.5);
    return fract(p.x * p.y);
  }
  float noise(vec2 p) {
    vec2 cell = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(cell), hash(cell + vec2(1.0, 0.0)), f.x),
      mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }
`

interface ShaderPatch {
  uniforms: Record<string, THREE.IUniform>
  /** Code to add after an include of the standard material, by name of the include. */
  vertex: Record<string, string>
  fragment?: Record<string, string>
}

const addAfterIncludes = (source: string, additions: Record<string, string>): string =>
  Object.entries(additions).reduce((code, [name, addition]) => {
    const include = `#include <${name}>`
    return code.replace(include, `${include}\n${addition}`)
  }, source)

const patchMaterial = (material: THREE.Material, { uniforms, vertex, fragment = {} }: ShaderPatch): THREE.Material =>
  Object.assign(material, {
    onBeforeCompile: (shader: THREE.WebGLProgramParametersWithUniforms) => {
      Object.assign(shader.uniforms, uniforms)
      Object.assign(shader, {
        vertexShader: addAfterIncludes(shader.vertexShader, vertex),
        fragmentShader: addAfterIncludes(shader.fragmentShader, fragment),
      })
    },
  })

export interface CutUniforms {
  uRing: THREE.IUniform<number>
  uGrown: THREE.IUniform<number>
  uTrunkRadius: THREE.IUniform<number>
}

/** How far the ring in view stands out of the cut, and the plate of the plan in view out of the bark. Marks on them follow. */
export const RING_LIFT = 0.42
export const PLATE_LIFT = 0.42

/** The pith, ring -1, moves with the first ring. */
const LIFT_RING = /* glsl */ `
  transformed.y += max(0.0, 1.0 - abs(max(aRing, 0.0) - uRing)) * ${RING_LIFT.toFixed(2)};
`

/** Shadows are drawn with a material of their own, which has to move the same vertices. */
export const createCutShadowMaterial = (uniforms: CutUniforms): THREE.Material =>
  patchMaterial(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), {
    uniforms: { uRing: uniforms.uRing },
    vertex: {
      common: /* glsl */ `
        attribute float aRing;
        uniform float uRing;
      `,
      begin_vertex: LIFT_RING,
    },
  })

/**
 * Wood. Each ring goes from pale early wood to a dark line of late wood. The
 * grain runs outward only: a line along the rings would look like a year. A
 * ring of which nothing is known is grey and hatched, unlike an empty one.
 */
export const createCutMaterial = (uniforms: CutUniforms): THREE.Material =>
  patchMaterial(new THREE.MeshStandardMaterial({ roughness: 0.82 }), {
    uniforms: { uRing: uniforms.uRing, uGrown: uniforms.uGrown, uTrunkRadius: uniforms.uTrunkRadius },
    vertex: {
      common: /* glsl */ `
        attribute float aRing;
        attribute float aShare;
        attribute float aUnknown;
        attribute float aRadius;
        uniform float uRing;
        varying float vRing;
        varying float vShare;
        varying float vUnknown;
        varying float vRadius;
        varying vec2 vPlace;
      `,
      begin_vertex: /* glsl */ `
        ${LIFT_RING}
        vRing = aRing;
        vShare = aShare;
        vUnknown = aUnknown;
        vRadius = aRadius;
        vPlace = position.xz;
      `,
    },
    fragment: {
      common: /* glsl */ `
        ${NOISE}
        uniform float uRing;
        uniform float uGrown;
        uniform float uTrunkRadius;
        varying float vRing;
        varying float vShare;
        varying float vUnknown;
        varying float vRadius;
        varying vec2 vPlace;
      `,
      color_fragment: /* glsl */ `
        float outward = clamp(vRadius / uTrunkRadius, 0.0, 1.0);
        float around = atan(vPlace.x, vPlace.y);
        vec3 early = mix(vec3(0.62, 0.36, 0.18), vec3(0.86, 0.64, 0.4), smoothstep(0.0, 0.85, outward));
        vec3 late = mix(vec3(0.27, 0.12, 0.05), vec3(0.42, 0.22, 0.1), outward);
        float lateWood = smoothstep(0.55, 1.0, vShare) * 0.75 + smoothstep(0.93, 0.98, vShare) * 0.25;
        vec3 wood = mix(early, late, lateWood * step(0.0, vRing));

        // Rays from the pith, and pores.
        float rays = noise(normalize(vPlace + 1e-4) * 46.0 + vRadius * 0.7);
        float pores = noise(vPlace * 46.0);
        wood *= 0.9 + 0.16 * rays + 0.08 * pores;

        float hatch = smoothstep(0.42, 0.5, abs(fract(around * 88.0 / 6.2831853 + vRadius * 3.0) - 0.5) * 2.0);
        wood = mix(wood, mix(vec3(0.3, 0.29, 0.28), vec3(0.52, 0.5, 0.48), hatch), vUnknown * step(0.5, vUnknown));

        // The ring in view stands out from its neighbours.
        float inView = max(0.0, 1.0 - abs(vRing - uRing));
        wood *= 0.92 + 0.16 * inView;

        // Wood that has not grown yet, at this point of the story.
        float future = clamp(vRing + 1.0 - uGrown, 0.0, 1.0);
        wood = mix(wood, mix(vec3(0.98, 0.88, 0.7), wood, 0.22), future * 0.85);
        diffuseColor.rgb = wood;
      `,
    },
  })

export interface BarkUniforms {
  uPlan: THREE.IUniform<number>
}

export const createBarkMaterial = (uniforms: BarkUniforms): THREE.Material =>
  patchMaterial(new THREE.MeshStandardMaterial({ roughness: 0.95, vertexColors: true, side: THREE.DoubleSide }), {
    uniforms: { uPlan: uniforms.uPlan },
    vertex: {
      common: /* glsl */ `
        attribute float aPlate;
        uniform float uPlan;
      `,
      begin_vertex: /* glsl */ `
        transformed.y += max(0.0, 1.0 - abs(aPlate - uPlan)) * ${PLATE_LIFT.toFixed(2)};
      `,
    },
  })

const BRAND_SIZE = 256

/**
 * The mark of a burn: the PLANT leaves, pressed into the wood with a branding
 * iron that has long gone cold. Matte and brown, with a little scorch around.
 */
export const createBrandMaterial = (): THREE.Material => {
  const canvas = document.createElement('canvas')
  canvas.width = BRAND_SIZE
  canvas.height = BRAND_SIZE
  const context = canvas.getContext('2d')
  if (context) {
    context.scale(BRAND_SIZE / 100, BRAND_SIZE / 100)
    const scorch = context.createRadialGradient(50, 50, 20, 50, 50, 50)
    scorch.addColorStop(0, 'rgba(96, 52, 22, 0.5)')
    scorch.addColorStop(0.7, 'rgba(96, 52, 22, 0.42)')
    scorch.addColorStop(1, 'rgba(96, 52, 22, 0)')
    context.fillStyle = scorch
    context.fillRect(0, 0, 100, 100)

    context.strokeStyle = '#3a2011'
    context.fillStyle = '#3a2011'
    context.lineCap = 'round'
    context.lineWidth = 5
    context.beginPath()
    context.arc(50, 50, 37, 0, Math.PI * 2)
    context.stroke()
    context.beginPath()
    context.moveTo(50, 74)
    context.quadraticCurveTo(51, 60, 50, 48)
    context.stroke()
    // Two leaves, like the logo.
    context.fill(new Path2D('M50 52 C32 53 24 42 25 29 C40 29 50 37 50 52 Z'))
    context.fill(new Path2D('M51 60 C51 44 61 36 76 38 C76 51 67 60 51 60 Z'))
  }
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 8
  const material = new THREE.MeshStandardMaterial({
    map,
    transparent: true,
    depthWrite: false,
    roughness: 1,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  })
  material.addEventListener('dispose', () => map.dispose())
  return material
}
