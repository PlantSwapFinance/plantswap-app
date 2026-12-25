import { RefObject, useLayoutEffect, useState } from 'react'

const GAP = 24
const EDGE = 16
const MIN_WIDTH = 240
const MAX_WIDTH = 380

/** Width for something beside an element with `right` as its right side, or `null` when there is no room. */
export const getRoom = (pageWidth: number, right: number): number | null => {
  const room = Math.floor(pageWidth - right - GAP - EDGE)
  return room >= MIN_WIDTH ? Math.min(room, MAX_WIDTH) : null
}

/**
 * How wide something to the right of an element can be. Measured, because the
 * side menu takes more or less of the window depending on whether it is open.
 */
const useRoomBeside = (ref: RefObject<HTMLElement | null>): number | null => {
  const [room, setRoom] = useState<number | null>(null)

  useLayoutEffect(() => {
    const element = ref.current
    const page = element?.parentElement
    if (!element || !page || typeof ResizeObserver === 'undefined') return undefined
    const measure = () => setRoom(getRoom(page.getBoundingClientRect().right, element.getBoundingClientRect().right))
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(page)
    return () => observer.disconnect()
  }, [ref])

  return room
}

export default useRoomBeside
