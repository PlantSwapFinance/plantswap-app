import { addEffect, EMPTY_QUEUE, MAX_RUNNING, MAX_WAIT_MS, removeEffect } from 'components/Effects3D/effectsQueue'
import type { Effect } from 'components/Effects3D/types'

const origin = { left: 0, top: 0, width: 10, height: 10 }
const effect = (id: number, type: 'harvest' | 'bloom' = 'harvest', requestedAt = 0) =>
  ({ id, type, request: { origin, amount: 1 }, requestedAt }) as Effect
const add = (...effects: Effect[]) => effects.reduce(addEffect, EMPTY_QUEUE)
const ids = (effects: Effect[]) => effects.map(({ id }) => id)

describe('the effects queue', () => {
  it('never runs more than two effects', () => {
    let queue = EMPTY_QUEUE
    for (let id = 0; id < 10; id++) {
      queue = addEffect(queue, effect(id))
      expect(queue.running.length).toBeLessThanOrEqual(MAX_RUNNING)
    }
    expect(ids(queue.running)).toEqual([8, 9])
    expect(queue.waiting).toEqual([])
  })

  it('replaces the oldest effect of the same type', () => {
    expect(ids(add(effect(0), effect(1, 'bloom'), effect(2)).running)).toEqual([1, 2])
  })

  it('makes another type wait for its turn', () => {
    const queue = add(effect(0), effect(1), effect(2, 'bloom'))
    expect(ids(queue.running)).toEqual([0, 1])
    expect(ids(queue.waiting)).toEqual([2])
    expect(ids(removeEffect(queue, 0, 100).running)).toEqual([1, 2])
  })

  it('drops an effect that waited too long', () => {
    const queue = removeEffect(add(effect(0), effect(1), effect(2, 'bloom')), 0, MAX_WAIT_MS + 1)
    expect(ids(queue.running)).toEqual([1])
    expect(queue.waiting).toEqual([])
  })

  it('does not change when the effect is already gone', () => {
    const queue = add(effect(0))
    expect(removeEffect(queue, 7, 0)).toBe(queue)
  })
})
