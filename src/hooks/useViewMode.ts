import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  VIEW_PARAM,
  ViewMode,
  resolveViewMode,
  viewModeFromParam,
  viewModeToParam,
} from 'components/ToggleView/viewMode'

const readStored = (localStorageKey: string): ViewMode | null => {
  try {
    const raw = localStorage.getItem(localStorageKey)
    const value = raw ? JSON.parse(raw) : null
    return (Object.values(ViewMode) as string[]).includes(value) ? (value as ViewMode) : null
  } catch (error) {
    return null
  }
}

interface UseViewModeOptions {
  /** Remembers the choice on this device, for visits whose URL does not name a view. */
  localStorageKey: string
  defaultMode?: ViewMode
  /** Whether the page can show the 3D farm view right now. See `useFarmViewAvailable`. */
  farmAvailable?: boolean
}

/**
 * The card / list / 3D choice of a page. It lives in the URL (`?view=card`,
 * `list` or `3d`), so a refresh or a shared link opens the same view, and it
 * is remembered on the device for links that do not name one.
 */
const useViewMode = ({
  localStorageKey,
  defaultMode = ViewMode.TABLE,
  farmAvailable = false,
}: UseViewModeOptions): [ViewMode, (mode: ViewMode) => void] => {
  const [searchParams, setSearchParams] = useSearchParams()
  const [stored, setStored] = useState(() => readStored(localStorageKey))

  const param = searchParams.get(VIEW_PARAM)
  const viewMode = resolveViewMode(viewModeFromParam(param), stored, defaultMode, farmAvailable)
  const viewParam = viewModeToParam(viewMode)

  // Keeps the URL naming the view on show: on arrival without one, and after
  // a link inside the page (live / finished) dropped it.
  useEffect(() => {
    if (param === viewParam) return
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        next.set(VIEW_PARAM, viewParam)
        return next
      },
      { replace: true },
    )
  }, [param, viewParam, setSearchParams])

  const setViewMode = useCallback(
    (mode: ViewMode) => {
      setStored(mode)
      try {
        localStorage.setItem(localStorageKey, JSON.stringify(mode))
      } catch (error) {
        // Private browsing: the URL still carries the choice.
      }
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current)
          next.set(VIEW_PARAM, viewModeToParam(mode))
          return next
        },
        { replace: true },
      )
    },
    [localStorageKey, setSearchParams],
  )

  return [viewMode, setViewMode]
}

export default useViewMode
