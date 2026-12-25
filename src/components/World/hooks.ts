import { RefObject, useLayoutEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { isWorldFlagOn } from './flag'
import { getPlace } from './places'
import { HomeContent, useWorldStore } from './store'

/** Whether this visitor gets the valley at all. Pages lay themselves out by this, so nothing moves when it appears. */
export const useWorldAvailable = (): boolean => useWorldStore((state) => state.available)

/** True once the valley is behind this page, so the page lets it show through. */
export const useInValley = (): boolean => {
  const { pathname } = useLocation()
  const on = useWorldStore((state) => state.available && state.ready && !state.failed)
  return on && getPlace(pathname) !== null
}

/** Lets the valley show through one element of the page. The element decides how much of it is seen. */
export const useWorldOpening = (element: RefObject<HTMLElement | null>) => {
  useLayoutEffect(() => {
    if (!isWorldFlagOn()) return undefined
    const opening = element.current
    useWorldStore.setState({ opening })
    return () => useWorldStore.setState((state) => (state.opening === opening ? { opening: null } : state))
  }, [element])
}

/** Hands the home page's sections and land to the scene. A layout effect: the sections are in the DOM by then. */
export const usePublishHome = ({ sections, labels, land, hotspots }: HomeContent) => {
  useLayoutEffect(() => {
    if (isWorldFlagOn()) useWorldStore.setState({ home: { sections, labels, land, hotspots } })
  }, [sections, labels, land, hotspots])
}
