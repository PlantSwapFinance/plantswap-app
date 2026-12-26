/** Scene colours per theme. The sky and ground continue the gradients of the plain page. */
export interface JourneyPalette {
  skyTop: string
  /** Also the fog colour, so the ground melts into the sky. */
  horizon: string
  cloud: string
  /** The three ridges behind the valley, furthest first. */
  ridges: [string, string, string]
  ground: string
  /** The second green of the meadow. */
  meadow: string
  /** Grass blades are between these two. */
  grass: [string, string]
  /** How dark the shadows of clouds are, 0 to 1. */
  cloudShade: number
  furrow: string
  /** The ridges of soil that draw the logo. */
  soil: string
  /** The mown plot around the logo at the end. */
  stripes: [string, string]
  hemisphereSky: string
  hemisphereGround: string
  hemisphereIntensity: number
  sun: string
  sunIntensity: number
  /** How much smooth surfaces mirror what is around them. */
  reflections: number
}

const LIGHT: JourneyPalette = {
  skyTop: '#8fd3ea',
  horizon: '#cdeec2',
  cloud: '#ffffff',
  ridges: ['#a5d8c4', '#86c99a', '#6dbb76'],
  ground: '#7fcb6a',
  meadow: '#5fb556',
  grass: ['#62b653', '#97d670'],
  cloudShade: 0.16,
  furrow: '#7d5a40',
  soil: '#5e3a29',
  stripes: ['#c3e895', '#a5d97c'],
  hemisphereSky: '#f2fbff',
  hemisphereGround: '#7fae68',
  hemisphereIntensity: 1.55,
  sun: '#fff0cf',
  sunIntensity: 2.9,
  reflections: 0.35,
}

const DARK: JourneyPalette = {
  skyTop: '#10231f',
  horizon: '#24503c',
  cloud: '#3a6a55',
  ridges: ['#1f4736', '#1a3d2e', '#163427'],
  ground: '#4b7a58',
  meadow: '#38664a',
  grass: ['#3d6c50', '#64946a'],
  cloudShade: 0.22,
  furrow: '#6b4f41',
  soil: '#3f2a20',
  stripes: ['#7fae84', '#6b9b74'],
  hemisphereSky: '#b9d8d0',
  hemisphereGround: '#4d6350',
  hemisphereIntensity: 1.35,
  sun: '#ffdca8',
  sunIntensity: 2.1,
  reflections: 0.25,
}

export const getPalette = (isDark: boolean): JourneyPalette => (isDark ? DARK : LIGHT)
