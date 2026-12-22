import { useState } from 'react'
import { useGameStore } from './store/useGameStore'
import { useBotPlayer } from './bot/useBotPlayer'
import { inCheck } from './magic/engine'
import Chessboard from './components/Chessboard'
import GameOverDialog from './components/GameOverDialog'
import MoveList from './components/MoveList'
import NewGameDialog from './components/NewGameDialog'
import PlayerBar from './components/PlayerBar'
import SpellPanel from './components/SpellPanel'
import TurnControls from './components/TurnControls'
import './App.css'

function App() {
  const game = useGameStore((s) => s.game)
  const resetGame = useGameStore((s) => s.resetGame)
  const toggleFlip = useGameStore((s) => s.toggleFlip)
  const flipped = useGameStore((s) => s.flipped)
  // The side at the bottom of the board is the one nearest the viewer.
  const bottom = flipped ? 'b' : 'w'
  const top = flipped ? 'w' : 'b'
  const [choosingGame, setChoosingGame] = useState(false)
  const botError = useBotPlayer()

  const side = game.turn === 'w' ? 'White' : 'Black'
  let status = `${side} to move · turn ${game.turns.length + 1}`
  if (game.result) status = 'Game over'
  else if (game.window) status = `${side} must decide`
  else if (inCheck(game, game.board, game.turn)) status = `${side} to move — check!`

  return (
    <main className="app">
      <h1>Magic Chess</h1>
      <p>{status}</p>
      {botError && <p className="notice">{botError}</p>}
      <TurnControls />
      <div className="game">
        <div className="board-column">
          <PlayerBar color={top} />
          <Chessboard />
          <PlayerBar color={bottom} />
        </div>
        <div className="side-column">
          <SpellPanel />
          <MoveList />
        </div>
      </div>
      <div className="controls">
        <button type="button" className="big-button" onClick={() => setChoosingGame(true)}>
          New game
        </button>
        <button type="button" className="big-button" onClick={toggleFlip}>
          Flip board
        </button>
        <button type="button" className="big-button" onClick={resetGame}>
          Reset board
        </button>
      </div>
      <GameOverDialog />
      {choosingGame && <NewGameDialog onClose={() => setChoosingGame(false)} />}
      <footer className="credits">
        The computer opponent is{' '}
        <a href="https://stockfishchess.org">Stockfish</a>, free software under the{' '}
        <a href="/stockfish/COPYING.txt">GNU GPL v3</a>. Source code:{' '}
        <a href="https://github.com/official-stockfish/Stockfish">Stockfish</a>,{' '}
        <a href="https://github.com/nmrugg/stockfish.js/tree/v19.0.2">Stockfish.js 19.0.2</a>.
      </footer>
    </main>
  )
}

export default App
