import { ViewMode, resolveViewMode, viewModeFromParam, viewModeToParam } from 'components/ToggleView/viewMode'

describe('view mode in the URL', () => {
  it('names the three views card, list and 3d', () => {
    expect(viewModeToParam(ViewMode.CARD)).toBe('card')
    expect(viewModeToParam(ViewMode.TABLE)).toBe('list')
    expect(viewModeToParam(ViewMode.FARM)).toBe('3d')
  })

  it('reads back what it writes, whatever the case', () => {
    ;[ViewMode.CARD, ViewMode.TABLE, ViewMode.FARM].forEach((mode) => {
      expect(viewModeFromParam(viewModeToParam(mode))).toBe(mode)
    })
    expect(viewModeFromParam('3D')).toBe(ViewMode.FARM)
  })

  it('ignores a missing or unknown value', () => {
    expect(viewModeFromParam(null)).toBeNull()
    expect(viewModeFromParam('')).toBeNull()
    expect(viewModeFromParam('grid')).toBeNull()
  })
})

describe('resolveViewMode', () => {
  it('prefers the URL, then the stored choice, then the default', () => {
    expect(resolveViewMode(ViewMode.CARD, ViewMode.FARM, ViewMode.TABLE, true)).toBe(ViewMode.CARD)
    expect(resolveViewMode(null, ViewMode.FARM, ViewMode.TABLE, true)).toBe(ViewMode.FARM)
    expect(resolveViewMode(null, null, ViewMode.TABLE, true)).toBe(ViewMode.TABLE)
  })

  it('shows the cards for a 3D choice where 3D is not on offer', () => {
    expect(resolveViewMode(ViewMode.FARM, null, ViewMode.TABLE, false)).toBe(ViewMode.CARD)
    expect(resolveViewMode(null, ViewMode.FARM, ViewMode.TABLE, false)).toBe(ViewMode.CARD)
    expect(resolveViewMode(ViewMode.TABLE, ViewMode.FARM, ViewMode.TABLE, false)).toBe(ViewMode.TABLE)
  })
})
