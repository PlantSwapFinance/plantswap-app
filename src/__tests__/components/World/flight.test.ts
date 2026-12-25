import { FLIGHT_MS, createFlightPlan, mixPose } from 'components/World/flight'
import { readWorldFlag } from 'components/World/flag'
import { Place, getPlace } from 'components/World/places'
import { SETS, WorldPose, getPlacePose, getSet } from 'components/World/views'
import { CONTENT_ROUTES } from 'config/content/registry'

const HOME: WorldPose = { position: [0, 1, 5], target: [0, 1, 0], progress: 0, framed: 0 }
const FARMS = getPlacePose('farms', 1.6)

/** A plan that has drawn a frame at a place. */
const settledAt = (place: Place, pose: WorldPose) => {
  const plan = createFlightPlan()
  plan.goTo(place, false)
  plan.step(0, pose)
  return plan
}

describe('flight plan', () => {
  it('lasts under a second', () => {
    expect(FLIGHT_MS).toBeLessThan(1000)
  })

  it('leaves from where the camera is and lands on the place', () => {
    const plan = settledAt('home', HOME)
    plan.goTo('farms', true)
    expect(plan.step(5000, FARMS)).toEqual(HOME)
    expect(plan.isFlying()).toBe(true)
    expect(plan.step(5000 + FLIGHT_MS / 2, FARMS).framed).toBeCloseTo(0.5)
    expect(plan.step(5000 + FLIGHT_MS, FARMS)).toEqual(FARMS)
    expect(plan.isFlying()).toBe(false)
  })

  it('lands on time when a frame takes too long', () => {
    const plan = settledAt('home', HOME)
    plan.goTo('farms', true)
    plan.step(0, FARMS)
    expect(plan.step(3000, FARMS)).toEqual(FARMS)
  })

  it('lands at once when skipped, even before its first frame', () => {
    const plan = settledAt('farms', FARMS)
    plan.goTo('home', true)
    plan.skip()
    // The first frame is there already, and only then does the camera trail behind the scrollbar.
    expect(plan.mayTrail()).toBe(false)
    expect(plan.step(10, HOME)).toEqual(HOME)
    expect(plan.mayTrail()).toBe(true)
  })

  it('turns round in mid-air without a jump', () => {
    const plan = settledAt('home', HOME)
    plan.goTo('farms', true)
    plan.step(0, FARMS)
    const middle = plan.step(400, FARMS)
    plan.goTo('home', true)
    expect(plan.step(410, HOME)).toEqual(middle)
  })

  it('does not fly before anything has been drawn', () => {
    const plan = createFlightPlan()
    plan.goTo('farms', true)
    expect(plan.isFlying()).toBe(false)
  })

  it('rises over what lies between, and not at either end', () => {
    const far = getPlacePose('council', 1.6)
    expect(mixPose(HOME, far, 0)).toEqual(HOME)
    expect(mixPose(HOME, far, 0.5).position[1]).toBeGreaterThan(Math.max(HOME.position[1], far.position[1]) + 5)
    expect(mixPose(HOME, far, 1).position[1]).toBeCloseTo(far.position[1])
  })
})

describe('getPlace', () => {
  it('ignores case and a slash at the end, as the router does', () => {
    expect(getPlace('/verticalgardens')).toBe('verticalGardens')
    expect(getPlace('/verticalGardens/history/')).toBe('verticalGardens')
  })

  it('prefers the longer route', () => {
    expect(getPlace('/developmentfund')).toBe('fund')
    expect(getPlace('/developmentFund/split')).toBe('treasury')
    expect(getPlace('/collectiblesFarms')).toBe('collectiblesFarms')
  })

  it('has none for pages without a header to show it', () => {
    expect(getPlace('/farmsteads')).toBeNull()
    expect(getPlace('/foundation/donate')).toBeNull()
    expect(getPlace('/market/sellNft')).toBeNull()
  })

  it('covers every content page', () => {
    CONTENT_ROUTES.forEach(({ path }) => expect(getPlace(path)).not.toBeNull())
  })
})

describe('sets', () => {
  it('are found by the places that look at them', () => {
    expect(getSet('gardens')).toBe('gardens')
    expect(getSet('trade')).toBe('pond')
    expect(getSet('teams')).toBe('camp')
    expect(getSet('fund')).toBe('grove')
    expect(getSet('collectibles')).toBe('gallery')
    expect(getSet('collectiblesFarms')).toBe('yard')
    expect(getSet('market')).toBe('fair')
    expect(getSet('library')).toBe('library')
    expect(getSet('cabin')).toBe('podium')
    expect(getSet('treeToken')).toBe('nursery')
    expect(getSet('treasury')).toBe('sorting')
    expect(getSet('farms')).toBeNull()
    expect(getSet('home')).toBeNull()
  })

  it('stand too far apart to be seen from one another', () => {
    const spots = Object.values(SETS)
    spots.forEach((a, i) =>
      spots.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual(39)),
    )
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

  it('is on by default, remembers ?world=0 and forgets it on ?world=1', () => {
    const storage = createStorage()
    expect(readWorldFlag('', storage)).toBe(true)
    expect(readWorldFlag('?world=0', storage)).toBe(false)
    expect(readWorldFlag('?view=card', storage)).toBe(false)
    expect(readWorldFlag('?world=1', storage)).toBe(true)
    expect(readWorldFlag('', storage)).toBe(true)
  })
})
