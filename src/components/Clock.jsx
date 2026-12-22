import { useEffect, useState } from 'react'
import { formatClock, isTimed, timeLeft } from '../clock'
import { useGameStore } from '../store/useGameStore'

// One player's clock. While it runs it redraws several times a second, and when it reaches zero
// it tells the store that the player's time is up.
function Clock({ color }) {
  const clock = useGameStore((s) => s.clock)
  const running = clock.running === color
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!running) return
    const timer = setInterval(() => {
      const t = Date.now()
      setNow(t)
      if (timeLeft(useGameStore.getState().clock, color, t) <= 0) useGameStore.getState().flag(color)
    }, 100)
    return () => clearInterval(timer)
  }, [running, color])

  if (!isTimed(clock)) return null
  const left = timeLeft(clock, color, running ? Math.max(now, clock.since) : now)
  const low = left < 20_000
  return (
    <span className={`clock${running ? ' running' : ''}${low ? ' low' : ''}`} aria-label="Time left">
      {formatClock(left)}
    </span>
  )
}

export default Clock
