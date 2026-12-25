import { EFFECTS_3D } from 'config/constants/effects'
import { get3DCapability } from 'hooks/use3DCapability'
import { prefersReducedMotionNow } from 'hooks/usePrefersReducedMotion'

/** Whether an effect may play right now: it is switched on, the device and the user allow 3D, and motion is welcome. */
const canPlay = (effect: keyof typeof EFFECTS_3D): boolean =>
  EFFECTS_3D[effect] && !prefersReducedMotionNow() && get3DCapability() !== 'off'

export default canPlay
