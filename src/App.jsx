import { useState } from 'react'
import { canAbort, useGameStore } from './store/useGameStore'
import { useBotPlayer } from './bot/useBotPlayer'
import { inCheck } from './magic/engine'
import Chessboard from './components/Chessboard'
import FirstMoveNotice from './components/FirstMoveNotice'
import GameOverDialog from './components/GameOverDialog'
import MoveList from './components/MoveList'
import NewGameDialog from './components/NewGameDialog'
import PastGames from './components/PastGames'
import TestAccounts from './components/TestAccounts'
import PlayerBar from './components/PlayerBar'
import SpellPanel from './components/SpellPanel'
import TurnControls from './components/TurnControls'
import './App.css'

function App() {
  const game = useGameStore((s) => s.game)
  const resetGame = useGameStore((s) => s.resetGame)
  const toggleFlip = useGameStore((s) => s.toggleFlip)
  const flipped = useGameStore((s) => s.flipped)
  const abortGame = useGameStore((s) => s.abortGame)
  const resign = useGameStore((s) => s.resign)
  const abortable = useGameStore((s) => canAbort(s.game))
  const players = useGameStore((s) => s.players)
  const spellsEnabled = useGameStore((s) => s.spellsEnabled)
  // Against the computer, the human side is the one aborting; on a shared screen, either may.
  const humans = ['w', 'b'].filter((c) => players[c].type !== 'bot')
  const aborter = humans.length === 1 ? humans[0] : null
  // Against the computer the human resigns; on a shared screen, the side to move.
  const resigner = humans.length === 1 ? humans[0] : game.turn
  // Accounts playing each other pick their cards first, so "Play again" opens New game for them.
  const picksCards = spellsEnabled && humans.length === 2 && humans.some((c) => players[c].accountId)
  const playAgain = () => (picksCards ? setChoosingGame(true) : resetGame())
  // The side at the bottom of the board is the one nearest the viewer.
  const bottom = flipped ? 'b' : 'w'
  const top = flipped ? 'w' : 'b'
  const [choosingGame, setChoosingGame] = useState(false)
  const [screen, setScreen] = useState('play') // 'play' | 'past' | 'accounts'
  const viewingPast = screen !== 'play'
  const botError = useBotPlayer()

  const side = game.turn === 'w' ? 'White' : 'Black'
  let status = `${side} to move · turn ${game.turns.length + 1}`
  if (game.result?.reason === 'aborted') status = 'Game aborted'
  else if (game.result) status = 'Game over'
  else if (game.window) status = `${side} must decide`
  else if (inCheck(game, game.board, game.turn)) status = `${side} to move — check!`

  return (
    <main className="app">
      <h1>Magic Chess</h1>
      {screen === 'past' && <PastGames onClose={() => setScreen('play')} />}
      {screen === 'accounts' && <TestAccounts onClose={() => setScreen('play')} />}
      {/* Hidden, not removed, while past games are shown: the game and its clocks carry on. */}
      <div className="play-area" hidden={viewingPast}>
        <p>{status}</p>
        <FirstMoveNotice />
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
          <button type="button" className="big-button" onClick={playAgain}>
            Reset board
          </button>
          {abortable && humans.length > 0 && (
            <button
              type="button"
              className="big-button"
              title="Until a third move is made, either player can abort. The game then counts for neither player."
              onClick={() => abortGame(aborter)}
            >
              Abort game
            </button>
          )}
          {!abortable && !game.result && humans.length > 0 && (
            <button
              type="button"
              className="big-button"
              onClick={() => {
                // eslint-disable-next-line no-alert
                if (window.confirm(`Resign this game as ${resigner === 'w' ? 'White' : 'Black'}?`)) resign(resigner)
              }}
            >
              Resign{humans.length === 2 ? ` (${resigner === 'w' ? 'White' : 'Black'})` : ''}
            </button>
          )}
          <button type="button" className="big-button" onClick={() => setScreen('past')}>
            Past games
          </button>
          <button type="button" className="big-button" onClick={() => setScreen('accounts')}>
            Accounts
          </button>
        </div>
        <GameOverDialog onPlayAgain={playAgain} />
        {choosingGame && <NewGameDialog onClose={() => setChoosingGame(false)} />}
      </div>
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
