import { useCallback, useState } from 'react'
import use3DCapability, { LITE_VIEWPORT_WIDTH } from 'hooks/use3DCapability'
import useMinWidth from 'hooks/useMinWidth'

/**
 * Whether a page can offer the 3D farm view. It needs 3D, and a viewport of
 * at least the `md` breakpoint: below it the tower labels would be too dense
 * to read or tap.
 *
 * `markUnavailable` is for the farm view's `onUnavailable`: once the scene
 * has failed, the option is withdrawn for the rest of the visit.
 *
 * Where the view is not available, a stored "Farm" preference should show
 * the cards instead: see `resolveViewMode`.
 */
const useFarmViewAvailable = (): { available: boolean; markUnavailable: () => void } => {
  const capability = use3DCapability()
  const isWideEnough = useMinWidth(LITE_VIEWPORT_WIDTH)
  const [failed, setFailed] = useState(false)
  const markUnavailable = useCallback(() => setFailed(true), [])

  return { available: capability !== 'off' && isWideEnough && !failed, markUnavailable }
}

export default useFarmViewAvailable
