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
  uTrunkRadius: THREE.IUniform<number>
}

/**
 * Wood. Each ring goes from pale early wood to a dark line of late wood. The
 * grain runs outward only: a line along the rings would look like a year. A
 * ring of which nothing is known is grey and hatched, unlike an empty one.
 */
export const createCutMaterial = (uniforms: CutUniforms): THREE.Material =>
  patchMaterial(new THREE.MeshStandardMaterial({ roughness: 0.82 }), {
    uniforms: { uRing: uniforms.uRing, uTrunkRadius: uniforms.uTrunkRadius },
    vertex: {
      common: /* glsl */ `
        attribute float aRing;
        attribute float aShare;
        attribute float aUnknown;
        attribute float aRadius;
        varying float vRing;
        varying float vShare;
        varying float vUnknown;
        varying float vRadius;
        varying vec2 vPlace;
      `,
      begin_vertex: /* glsl */ `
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
        wood *= 0.88 + 0.24 * inView;
        diffuseColor.rgb = wood;
      `,
    },
  })

export interface BarkUniforms {
  uPlan: THREE.IUniform<number>
}

/** How far the plate of the plan in view rises. The bud on it has to follow. */
export const PLATE_LIFT = 0.22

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

export interface ScarUniforms {
  uTime: THREE.IUniform<number>
  /** Brightness of the glow around the crack. */
  uGlow: THREE.IUniform<number>
}

/** A burn: a crack that still glows, in charred wood. For an instanced plane that lies on the cut. */
export const createScarMaterial = (uniforms: ScarUniforms): THREE.Material =>
  new THREE.ShaderMaterial({
    uniforms: { uTime: uniforms.uTime, uGlow: uniforms.uGlow },
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    vertexShader: /* glsl */ `
      varying vec2 vPlace;
      varying float vSeed;
      void main() {
        vPlace = uv * 2.0 - 1.0;
        vSeed = float(gl_InstanceID);
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      ${NOISE}
      uniform float uTime;
      uniform float uGlow;
      varying vec2 vPlace;
      varying float vSeed;
      void main() {
        float along = vPlace.y;
        float bend = (noise(vec2(along * 3.0, vSeed * 7.3)) - 0.5) * 0.5 + (noise(vec2(along * 11.0, vSeed * 3.1)) - 0.5) * 0.18;
        float taper = pow(max(0.0, 1.0 - along * along), 0.7);
        float away = abs(vPlace.x - bend * taper);
        float ragged = 0.75 + 0.5 * noise(vPlace * 7.0 + vSeed);
        float char = 1.0 - smoothstep(0.18, 0.52, away * ragged + (1.0 - taper) * 0.5);
        float crack = 1.0 - smoothstep(0.02, 0.15 * taper + 0.021, away);
        float ember = 0.75 + 0.25 * sin(uTime * 1.7 + vSeed * 2.4 + along * 3.0);
        float halo = exp(-away * 5.0) * taper * uGlow * ember;
        vec3 fire = mix(vec3(0.95, 0.2, 0.02), vec3(1.0, 0.78, 0.35), crack * crack * ember);
        vec3 color = mix(vec3(0.07, 0.035, 0.025), vec3(1.0, 0.32, 0.05), clamp(halo, 0.0, 0.75));
        color = mix(color, fire, crack);
        gl_FragColor = vec4(color, max(max(char * 0.92, crack), halo * 0.6) * smoothstep(0.0, 0.12, taper));
        #include <colorspace_fragment>
      }
    `,
  })
