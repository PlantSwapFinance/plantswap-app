import { useCallback, useEffect, useState } from 'react'

interface LoaderState<Result> {
  load: () => Promise<Result>
  data: Result | null
  failed: boolean
}

/**
 * Runs `load` on mount, whenever it changes (keep it stable: module level or `useCallback`) and on `reload`.
 * A reload keeps showing the previous data; another `load` starts empty, so its result is never mixed with the
 * previous one's.
 */
const useLoader = <Result>(load: () => Promise<Result>) => {
  const [state, setState] = useState<LoaderState<Result>>({ load, data: null, failed: false })
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    load()
      .then((data) => {
        if (!cancelled) setState({ load, data, failed: false })
      })
      .catch((error) => {
        console.error(error)
        if (!cancelled) setState((prev) => ({ load, data: prev.load === load ? prev.data : null, failed: true }))
      })
    return () => {
      cancelled = true
    }
  }, [load, reloadKey])

  const reload = useCallback(() => {
    setState((prev) => ({ ...prev, failed: false }))
    setReloadKey((key) => key + 1)
  }, [])

  const isCurrent = state.load === load
  return { data: isCurrent ? state.data : null, failed: isCurrent && state.failed, reload }
}

export default useLoader
