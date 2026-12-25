import React, { useEffect, useRef } from 'react'
import { JourneySections, SectionBox, getProgress, getScrollAnchors } from './journeyMap'

/** The three page sections the journey stops at, top to bottom. */
export type SectionRefs = readonly React.RefObject<HTMLElement | null>[]

/**
 * The menu slides in or out up to 200 ms after a scroll, over another 200 ms,
 * and moves the whole page with it without any scroll or resize event.
 */
const SETTLE_MS = 500

const toBox = (element: HTMLElement): SectionBox => {
  const rect = element.getBoundingClientRect()
  return { top: rect.top + window.scrollY, height: rect.height }
}

/**
 * Follows the page's own scroll and keeps the journey's progress in a ref,
 * for the scene to read in its frame loop. Scrolling never renders React and
 * is never altered.
 *
 * The app shell scrolls the window itself, not an inner container.
 */
const useScrollProgress = (sections: SectionRefs): React.RefObject<number> => {
  const progress = useRef(0)

  useEffect(() => {
    let settle = 0
    const measure = () => {
      const elements = sections.map((section) => section.current).filter((element) => element !== null)
      if (elements.length !== 3) return
      const { scrollHeight } = document.documentElement
      const anchors = getScrollAnchors(
        elements.map(toBox) as JourneySections,
        window.innerHeight,
        scrollHeight - window.innerHeight,
      )
      progress.current = getProgress(window.scrollY, anchors)
    }
    const onChange = () => {
      measure()
      window.clearTimeout(settle)
      settle = window.setTimeout(measure, SETTLE_MS)
    }

    onChange()
    window.addEventListener('scroll', onChange, { passive: true })
    window.addEventListener('resize', onChange)
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(onChange)
    sections.forEach((section) => section.current && observer?.observe(section.current))
    return () => {
      window.clearTimeout(settle)
      window.removeEventListener('scroll', onChange)
      window.removeEventListener('resize', onChange)
      observer?.disconnect()
    }
  }, [sections])

  return progress
}

export default useScrollProgress
