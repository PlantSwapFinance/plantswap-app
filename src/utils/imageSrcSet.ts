const RESOLUTIONS = [
  { suffix: '', width: 512 },
  { suffix: '@1.5x', width: 768 },
  { suffix: '@2x', width: 1024 },
]

export const getImageUrl = (base: string, name: string, suffix = '') => `${base}${name}${suffix}.png`

/** The `srcset` of a picture exported in the three sizes of the illustrations. */
export const getSrcSet = (base: string, name: string) =>
  RESOLUTIONS.map(({ suffix, width }) => `${getImageUrl(base, name, suffix)} ${width}w`).join(', ')
