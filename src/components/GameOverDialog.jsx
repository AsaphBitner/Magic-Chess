import { useState } from 'react'
import { useGameStore } from '../store/useGameStore'
import './GameOverDialog.css'

const COLOR_NAMES = { w: 'White', b: 'Black' }
const REASONS = {
  checkmate: 'By checkmate.',
  'king lost': 'The losing king was captured or destroyed.',
  'own king destroyed': 'The losing side destroyed its own king.',
  'king resurrected': 'Both kings were destroyed, and only one came back.',
  'both kings destroyed': 'Both kings were destroyed.',
  stalemate: 'By stalemate.',
  'insufficient material': 'Neither side can checkmate.',
  'threefold repetition': 'By threefold repetition.',
  'the fifty-move rule': 'By the fifty-move rule.',
  timeout: 'On time.',
  'timeout vs insufficient material': "Time ran out, but the other side couldn't checkmate.",
}

function GameOverDialog() {
  const result = useGameStore((s) => s.game.result)
  const gameId = useGameStore((s) => s.gameId)
  const resetGame = useGameStore((s) => s.resetGame)
  // Which finished game was closed, so a new one still pops up.
  const [closedAt, setClosedAt] = useState(null)

  if (!result || closedAt === gameId) return null

  const title = result.winner ? `${COLOR_NAMES[result.winner]} wins!` : 'Draw!'
  const detail = REASONS[result.reason] ?? `By ${result.reason}.`

  return (
    <div className="dialog-backdrop">
      <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="game-over-title">
        <h2 id="game-over-title">{title}</h2>
        <p>{detail}</p>
        <div className="dialog-buttons">
          <button type="button" className="big-button" onClick={resetGame}>
            Play again
          </button>
          <button type="button" className="big-button" onClick={() => setClosedAt(gameId)}>
            View board
          </button>
        </div>
      </div>
    </div>
  )
}

export default GameOverDialog
