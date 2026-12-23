import { useEffect, useState } from 'react'
import { SIDE_NAMES, firstMoveDeadline, useGameStore } from '../store/useGameStore'

// In a timed game, counts down the minute a player has to make their first move, and aborts the
// game when it runs out.
function FirstMoveNotice() {
  const deadline = useGameStore(firstMoveDeadline)
  const turn = useGameStore((s) => s.game.turn)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (deadline === null) return
    const tick = () => {
      const t = Date.now()
      setNow(t)
      useGameStore.getState().abortIfIdle(t)
    }
    tick()
    const timer = setInterval(tick, 250)
    return () => clearInterval(timer)
  }, [deadline])

  if (deadline === null) return null
  const seconds = Math.max(0, Math.ceil((deadline - now) / 1000))
  return (
    <p className={`first-move-notice${seconds <= 15 ? ' urgent' : ''}`}>
      {SIDE_NAMES[turn]} has {seconds} {seconds === 1 ? 'second' : 'seconds'} to make a first move, or
      the game is aborted.
    </p>
  )
}

export default FirstMoveNotice
