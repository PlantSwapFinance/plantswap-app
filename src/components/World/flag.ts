const KEY = 'plantswap.oneWorld'
const PARAM = 'world'

/**
 * The switch of the valley. On, unless the visitor opened a page with
 * `?world=0`; the device then remembers it until `?world=1`.
 */
export const readWorldFlag = (
  search: string,
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>,
): boolean => {
  const param = new URLSearchParams(search).get(PARAM)
  if (param === '0') storage.setItem(KEY, '0')
  else if (param !== null) storage.removeItem(KEY)
  return storage.getItem(KEY) !== '0'
}

let flag: boolean | undefined

/** Read once per page load, so it cannot change under a mounted canvas. */
export const isWorldFlagOn = (): boolean => {
  if (flag === undefined) {
    try {
      flag = readWorldFlag(window.location.search, window.localStorage)
    } catch {
      // Storage is blocked: only the address can say no.
      flag = new URLSearchParams(window.location.search).get(PARAM) !== '0'
    }
  }
  return flag
}
