const KEY = 'plantswap.oneWorld'
const PARAM = 'world'

/**
 * The switch of the "one world" prototype. Off unless the visitor opened a
 * page with `?world=1`; the device then remembers it until `?world=0`.
 */
export const readWorldFlag = (
  search: string,
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>,
): boolean => {
  const param = new URLSearchParams(search).get(PARAM)
  if (param === '1') storage.setItem(KEY, '1')
  else if (param !== null) storage.removeItem(KEY)
  return storage.getItem(KEY) === '1'
}

let flag: boolean | undefined

/** Read once per page load, so it cannot change under a mounted canvas. */
export const isWorldFlagOn = (): boolean => {
  if (flag === undefined) {
    try {
      flag = readWorldFlag(window.location.search, window.localStorage)
    } catch {
      // Storage is blocked: the prototype stays off.
      flag = false
    }
  }
  return flag
}
