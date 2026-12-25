import confetti from 'canvas-confetti'

const showConfetti = () => {
  confetti({
    resize: true,
    particleCount: 200,
    startVelocity: 30,
    gravity: 0.5,
    spread: 350,
    disableForReducedMotion: true,
    origin: {
      x: 0.5,
      y: 0.3,
    },
  })
}

export default showConfetti
