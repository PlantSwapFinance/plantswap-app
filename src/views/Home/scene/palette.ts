/** Scene colours per theme. The sky and ground continue the gradients of the plain page. */
export interface JourneyPalette {
  skyTop: string
  /** Also the fog colour, so the ground melts into the sky. */
  horizon: string
  ground: string
  furrow: string
  hemisphereSky: string
  hemisphereGround: string
  hemisphereIntensity: number
  sun: string
  sunIntensity: number
  /** Additive embers glow in the dark but vanish on a pale background. */
  additiveEmbers: boolean
}

const LIGHT: JourneyPalette = {
  skyTop: '#ffffff',
  horizon: '#d9f2cf',
  ground: '#7fcb6a',
  furrow: '#7d5a40',
  hemisphereSky: '#ffffff',
  hemisphereGround: '#7fae68',
  hemisphereIntensity: 2.2,
  sun: '#fff3d6',
  sunIntensity: 2.4,
  additiveEmbers: false,
}

const DARK: JourneyPalette = {
  skyTop: '#2d221f',
  horizon: '#183224',
  ground: '#54805f',
  furrow: '#6b4f41',
  hemisphereSky: '#c4dccf',
  hemisphereGround: '#4d6350',
  hemisphereIntensity: 1.9,
  sun: '#ffd9a0',
  sunIntensity: 1.7,
  additiveEmbers: true,
}

export const getPalette = (isDark: boolean): JourneyPalette => (isDark ? DARK : LIGHT)
