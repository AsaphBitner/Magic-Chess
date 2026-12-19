import { useGameStore } from './store/useGameStore'
import { inCheck } from './chess/rules'
import Chessboard from './components/Chessboard'
import GameOverDialog from './components/GameOverDialog'
import './App.css'

function App() {
  const turn = useGameStore((s) => s.turn)
  const board = useGameStore((s) => s.board)
  const result = useGameStore((s) => s.result)
  const moveCount = useGameStore((s) => s.history.length)
  const resetGame = useGameStore((s) => s.resetGame)
  const toggleFlip = useGameStore((s) => s.toggleFlip)

  const side = turn === 'w' ? 'White' : 'Black'
  let status = `${side} to move · ${moveCount} moves played`
  if (result) status = 'Game over'
  else if (inCheck(board, turn)) status = `${side} to move — check!`

  return (
    <main className="app">
      <h1>Magic Chess</h1>
      <p>{status}</p>
      <Chessboard />
      <div className="controls">
        <button type="button" className="big-button" onClick={toggleFlip}>
          Flip board
        </button>
        <button type="button" className="big-button" onClick={resetGame}>
          Reset board
        </button>
      </div>
      <GameOverDialog />
    </main>
  )
}

export default App
