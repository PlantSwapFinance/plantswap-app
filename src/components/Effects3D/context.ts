import { createContext, useContext } from 'react'
import type { PlayEffect } from './types'

export const Effects3DContext = createContext<{ play: PlayEffect }>({ play: () => false })

/**
 * Short 3D effects over the whole page. Call `play` once the outcome is known
 * to be a success, never before:
 *
 *   const { play } = useEffects3D()
 *   play('harvest', { origin: originOf(button), amount })
 */
export const useEffects3D = () => useContext(Effects3DContext)
