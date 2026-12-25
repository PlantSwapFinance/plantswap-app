import { useCallback } from 'react'
import showConfetti from 'utils/confetti'
import { useEffects3D } from './context'

/** Celebrates in 3D from the upper middle of the page, or with confetti where 3D does not run. */
const useCelebration = (): (() => void) => {
  const { play } = useEffects3D()

  return useCallback(() => {
    const origin = { left: window.innerWidth / 2, top: window.innerHeight * 0.3, width: 0, height: 0 }
    if (!play('celebration', { origin })) showConfetti()
  }, [play])
}

export default useCelebration
