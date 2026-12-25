import { useEffect, useState } from 'react'
import { BurnEventRow, readBurnEvents } from 'utils/calls/burnEvents'

export interface BurnEvents {
  /** Null until the log has loaded, and for good when it could not be. An empty log is an empty array. */
  events: BurnEventRow[] | null
  failed: boolean
}

/** The PLANT burns recorded in the database. */
const useBurnEvents = (): BurnEvents => {
  const [events, setEvents] = useState<BurnEventRow[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    readBurnEvents()
      .then((rows) => {
        if (active) setEvents(rows)
      })
      .catch((error) => {
        console.error(error)
        if (active) setFailed(true)
      })
    return () => {
      active = false
    }
  }, [])

  return { events, failed }
}

export default useBurnEvents
