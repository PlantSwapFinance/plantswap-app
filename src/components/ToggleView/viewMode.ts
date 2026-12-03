// Kept free of React and the UI kit, so it can be used and tested on its own.

export enum ViewMode {
  TABLE = 'TABLE',
  CARD = 'CARD',
  FARM = 'FARM',
}

/** The query parameter that names the view, e.g. `/farms?view=3d`. */
export const VIEW_PARAM = 'view'

const PARAM_BY_MODE: Record<ViewMode, string> = {
  [ViewMode.TABLE]: 'list',
  [ViewMode.CARD]: 'card',
  [ViewMode.FARM]: '3d',
}

export const viewModeToParam = (mode: ViewMode): string => PARAM_BY_MODE[mode]

export const viewModeFromParam = (param: string | null | undefined): ViewMode | null => {
  const wanted = param?.toLowerCase()
  const match = (Object.keys(PARAM_BY_MODE) as ViewMode[]).find((mode) => PARAM_BY_MODE[mode] === wanted)
  return match ?? null
}

/**
 * The view to show: the one the URL names, else the one last chosen on this
 * device, else the default. A 3D choice shows the cards where 3D is not on offer.
 */
export const resolveViewMode = (
  fromUrl: ViewMode | null,
  stored: ViewMode | null,
  defaultMode: ViewMode,
  farmAvailable: boolean,
): ViewMode => {
  const wanted = fromUrl ?? stored ?? defaultMode
  return wanted === ViewMode.FARM && !farmAvailable ? ViewMode.CARD : wanted
}
