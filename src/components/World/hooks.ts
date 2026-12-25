import { RefObject, useLayoutEffect } from 'react'
import { isWorldFlagOn } from './flag'
import { HomeContent, useWorldStore } from './store'

/** True once the valley is on screen, so the page lets it show through. */
export const useWorldOn = (): boolean => useWorldStore((state) => state.available && state.ready && !state.failed)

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
