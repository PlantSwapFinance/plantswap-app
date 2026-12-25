import use3DCapability, { LITE_VIEWPORT_WIDTH } from 'hooks/use3DCapability'
import useMinWidth from 'hooks/useMinWidth'
import usePrefersReducedMotion from 'hooks/usePrefersReducedMotion'

/** Whether this visitor gets the journey at all. */
const useJourneyAvailable = (): boolean => {
  const capability = use3DCapability()
  const isWideEnough = useMinWidth(LITE_VIEWPORT_WIDTH)
  const reducedMotion = usePrefersReducedMotion()
  return capability !== 'off' && isWideEnough && !reducedMotion
}

export default useJourneyAvailable
