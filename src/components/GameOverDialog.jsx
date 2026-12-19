import { useState } from 'react'
import { useGameStore } from '../store/useGameStore'
import './GameOverDialog.css'

const COLOR_NAMES = { w: 'White', b: 'Black' }

function GameOverDialog() {
  const result = useGameStore((s) => s.result)
  const moveCount = useGameStore((s) => s.history.length)
  const resetGame = useGameStore((s) => s.resetGame)
  // Which finished game (by move count) was closed, so a new one still pops up.
  const [closedAt, setClosedAt] = useState(null)

  if (!result || closedAt === moveCount) return null

  const title = result.winner ? `${COLOR_NAMES[result.winner]} wins!` : 'Draw!'
  const detail = result.winner ? `By checkmate.` : `By ${result.reason}.`

  return (
    <div className="dialog-backdrop">
      <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="game-over-title">
        <h2 id="game-over-title">{title}</h2>
        <p>{detail}</p>
        <div className="dialog-buttons">
          <button type="button" className="big-button" onClick={resetGame}>
            Play again
          </button>
          <button type="button" className="big-button" onClick={() => setClosedAt(moveCount)}>
            View board
          </button>
        </div>
      </div>
    </div>
  )
}

export default GameOverDialog
