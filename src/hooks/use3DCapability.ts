import { useEffect, useState } from 'react'
import { useUserStore } from 'state/user/store'

/**
 * How much 3D the current device and user should get.
 *
 * - `off`: render the static fallback and never download three.js.
 * - `lite`: render 3D without the expensive extras (shadows, postprocessing, large particle counts).
 * - `full`: everything.
 *
 * Reduced motion is deliberately not part of this: it means "render a still
 * frame", which Scene3D handles on its own.
 */
export type Capability3D = 'full' | 'lite' | 'off'

/** Matches the `md` breakpoint of the @plantswap/uikit theme. */
export const LITE_VIEWPORT_WIDTH = 852
export const LITE_MAX_CORES = 4
export const LITE_MAX_MEMORY_GB = 4

export interface Capability3DInputs {
  /** The user's "3D effects" setting. */
  enabled: boolean
  webgl2: boolean
  saveData?: boolean
  hardwareConcurrency?: number
  /** `navigator.deviceMemory`, in GB. Chromium only. */
  deviceMemory?: number
  viewportWidth?: number
}

export const resolve3DCapability = ({
  enabled,
  webgl2,
  saveData,
  hardwareConcurrency,
  deviceMemory,
  viewportWidth,
}: Capability3DInputs): Capability3D => {
  if (!enabled || !webgl2 || saveData) {
    return 'off'
  }
  if (
    (hardwareConcurrency !== undefined && hardwareConcurrency <= LITE_MAX_CORES) ||
    (deviceMemory !== undefined && deviceMemory <= LITE_MAX_MEMORY_GB) ||
    (viewportWidth !== undefined && viewportWidth < LITE_VIEWPORT_WIDTH)
  ) {
    return 'lite'
  }
  return 'full'
}

let webgl2Support: boolean | undefined

/** Probes WebGL2 once per page load. The probe context is released straight away. */
export const detectWebGL2 = (): boolean => {
  if (webgl2Support !== undefined) {
    return webgl2Support
  }
  if (typeof document === 'undefined') {
    return false
  }
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    webgl2Support = Boolean(gl)
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
  } catch {
    webgl2Support = false
  }
  return webgl2Support
}

type NavigatorHints = Navigator & {
  connection?: { saveData?: boolean }
  deviceMemory?: number
}

const readInputs = (enabled: boolean): Capability3DInputs => {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return { enabled, webgl2: false }
  }
  const hints = navigator as NavigatorHints
  return {
    enabled,
    // Skip the probe when 3D is off anyway, so no GL context is ever created.
    webgl2: enabled && detectWebGL2(),
    saveData: hints.connection?.saveData,
    hardwareConcurrency: hints.hardwareConcurrency,
    deviceMemory: hints.deviceMemory,
    viewportWidth: window.innerWidth,
  }
}

/**
 * The 3D capability right now, for code that runs outside of a render. Unlike
 * the hook, it costs nothing until it is called: the first call probes WebGL2.
 */
export const get3DCapability = (): Capability3D => resolve3DCapability(readInputs(useUserStore.getState().effects3D))

/**
 * Returns the 3D capability for this device, honouring the user's "3D effects"
 * setting. Updates when the setting changes or the viewport crosses the `md`
 * breakpoint.
 */
const use3DCapability = (): Capability3D => {
  const enabled = useUserStore((state) => state.effects3D)
  const [capability, setCapability] = useState<Capability3D>(() => resolve3DCapability(readInputs(enabled)))

  useEffect(() => {
    const update = () => setCapability(resolve3DCapability(readInputs(enabled)))
    update()
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return undefined
    }
    const mediaQueryList = window.matchMedia(`(max-width: ${LITE_VIEWPORT_WIDTH - 1}px)`)
    mediaQueryList.addEventListener('change', update)
    return () => mediaQueryList.removeEventListener('change', update)
  }, [enabled])

  return capability
}

export default use3DCapability
