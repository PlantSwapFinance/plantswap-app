/** Smooth noise for the shaders of the landscape: 0 to 1, and cheap enough for a full screen. */
export const NOISE = /* glsl */ `
  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 345.45));
    p += dot(p, p + 34.345);
    return fract(p.x * p.y);
  }
  float valueNoise(vec2 p) {
    vec2 cell = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(cell), hash21(cell + vec2(1.0, 0.0)), f.x),
      mix(hash21(cell + vec2(0.0, 1.0)), hash21(cell + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }
  float layeredNoise(vec2 p) {
    return valueNoise(p) * 0.57 + valueNoise(p * 2.03 + 17.0) * 0.28 + valueNoise(p * 4.1 + 41.0) * 0.15;
  }
`
