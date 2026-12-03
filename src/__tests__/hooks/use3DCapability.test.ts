import {
  Capability3DInputs,
  LITE_MAX_CORES,
  LITE_MAX_MEMORY_GB,
  LITE_VIEWPORT_WIDTH,
  resolve3DCapability,
} from 'hooks/use3DCapability'

const desktop: Capability3DInputs = {
  enabled: true,
  webgl2: true,
  saveData: false,
  hardwareConcurrency: 8,
  deviceMemory: 8,
  viewportWidth: 1440,
}

describe('resolve3DCapability', () => {
  it('is full on a capable desktop', () => {
    expect(resolve3DCapability(desktop)).toBe('full')
  })

  it('is full when the browser exposes no hardware hints', () => {
    expect(resolve3DCapability({ enabled: true, webgl2: true })).toBe('full')
  })

  describe('off', () => {
    it('when the user turned 3D effects off', () => {
      expect(resolve3DCapability({ ...desktop, enabled: false })).toBe('off')
    })

    it('without WebGL2', () => {
      expect(resolve3DCapability({ ...desktop, webgl2: false })).toBe('off')
    })

    it('when the browser asks to save data', () => {
      expect(resolve3DCapability({ ...desktop, saveData: true })).toBe('off')
    })

    it('wins over lite', () => {
      expect(resolve3DCapability({ ...desktop, enabled: false, hardwareConcurrency: 2 })).toBe('off')
    })
  })

  describe('lite', () => {
    it('with few CPU cores', () => {
      expect(resolve3DCapability({ ...desktop, hardwareConcurrency: LITE_MAX_CORES })).toBe('lite')
      expect(resolve3DCapability({ ...desktop, hardwareConcurrency: LITE_MAX_CORES + 1 })).toBe('full')
    })

    it('with little memory', () => {
      expect(resolve3DCapability({ ...desktop, deviceMemory: LITE_MAX_MEMORY_GB })).toBe('lite')
      expect(resolve3DCapability({ ...desktop, deviceMemory: LITE_MAX_MEMORY_GB * 2 })).toBe('full')
    })

    it('below the md breakpoint', () => {
      expect(resolve3DCapability({ ...desktop, viewportWidth: LITE_VIEWPORT_WIDTH - 1 })).toBe('lite')
      expect(resolve3DCapability({ ...desktop, viewportWidth: LITE_VIEWPORT_WIDTH })).toBe('full')
    })
  })
})
