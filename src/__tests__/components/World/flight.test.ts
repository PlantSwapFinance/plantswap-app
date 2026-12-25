import { FARMS_PROGRESS, FLIGHT_MS, createFlightPlan } from 'components/World/flight'
import { getPlace } from 'components/World/places'
import { readWorldFlag } from 'components/World/flag'

const settledAt = (place: 'home' | 'farms', scroll = 0) => {
  const plan = createFlightPlan()
  plan.goTo(place, false)
  plan.step(0, scroll, scroll)
  return plan
}

describe('flight plan', () => {
  it('lasts under a second', () => {
    expect(FLIGHT_MS).toBeLessThan(1000)
  })

  it('leaves from the camera and lands on the fields', () => {
    const plan = settledAt('home', 0.2)
    plan.goTo('farms', true)
    // The camera still trails behind the scrollbar: the flight starts where it is.
    expect(plan.step(5000, 0.2, 0.15)).toEqual({ pose: { progress: 0.15, farms: 0 }, trail: false })
    const middle = plan.step(5000 + FLIGHT_MS / 2, 0.2, 0.15).pose
    expect(middle.farms).toBeCloseTo(0.5)
    expect(plan.isFlying()).toBe(true)
    expect(plan.step(5000 + FLIGHT_MS, 0.2, 0.4)).toEqual({
      pose: { progress: FARMS_PROGRESS, farms: 1 },
      trail: false,
    })
    expect(plan.isFlying()).toBe(false)
  })

  it('never moves backwards on the way', () => {
    const plan = settledAt('home')
    plan.goTo('farms', true)
    let previous = -1
    for (let now = 0; now <= FLIGHT_MS; now += 10) {
      const { progress } = plan.step(now, 0, 0).pose
      expect(progress).toBeGreaterThanOrEqual(previous)
      previous = progress
    }
  })

  it('lands on time when a frame takes too long', () => {
    const plan = settledAt('home')
    plan.goTo('farms', true)
    plan.step(0, 0, 0)
    expect(plan.step(3000, 0, 0).pose.farms).toBe(1)
  })

  it('lands at once when skipped, even before its first frame', () => {
    const plan = settledAt('farms')
    plan.goTo('home', true)
    plan.skip()
    expect(plan.step(10, 0.7, 0.5)).toEqual({ pose: { progress: 0.7, farms: 0 }, trail: false })
    expect(plan.step(20, 0.8, 0.7).trail).toBe(true)
  })

  it('flies back to wherever the page has been scrolled to by then', () => {
    const plan = settledAt('farms')
    plan.goTo('home', true)
    plan.step(0, 0, 0.5)
    expect(plan.step(FLIGHT_MS, 0.9, 0.3).pose).toEqual({ progress: 0.9, farms: 0 })
  })

  it('turns round in mid-air without a jump', () => {
    const plan = settledAt('home')
    plan.goTo('farms', true)
    plan.step(0, 0, 0)
    const middle = plan.step(400, 0, 0).pose
    plan.goTo('home', true)
    const turned = plan.step(410, 0, middle.progress).pose
    expect(turned.progress).toBeCloseTo(middle.progress)
    expect(turned.farms).toBeCloseTo(middle.farms)
  })

  it('does not fly before anything has been drawn', () => {
    const plan = createFlightPlan()
    plan.goTo('farms', true)
    expect(plan.isFlying()).toBe(false)
  })
})

describe('getPlace', () => {
  it('knows the pages with a place in the valley', () => {
    expect(getPlace('/')).toBe('home')
    expect(getPlace('/farms')).toBe('farms')
    expect(getPlace('/farms/history')).toBe('farms')
    expect(getPlace('/farmsteads')).toBeNull()
    expect(getPlace('/swap')).toBeNull()
  })
})

describe('readWorldFlag', () => {
  const createStorage = () => {
    const values = new Map<string, string>()
    return {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => void values.set(key, value),
      removeItem: (key: string) => void values.delete(key),
    }
  }

  it('is off by default, remembers ?world=1 and forgets it on ?world=0', () => {
    const storage = createStorage()
    expect(readWorldFlag('', storage)).toBe(false)
    expect(readWorldFlag('?world=1', storage)).toBe(true)
    expect(readWorldFlag('?view=card', storage)).toBe(true)
    expect(readWorldFlag('?world=0', storage)).toBe(false)
    expect(readWorldFlag('', storage)).toBe(false)
  })
})
