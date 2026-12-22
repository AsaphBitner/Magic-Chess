import { useEffect, useMemo, useState } from 'react'
import { canEndTurn, inCheck, movesRemaining, spellStepOptions } from '../magic/engine'
import { SPELLS } from '../magic/spells'
import { SIDE_NAMES, useGameStore } from '../store/useGameStore'
import { Piece } from './Chessboard'
import './TurnControls.css'

const WINDOW_SECONDS = 30
const WINDOW_TEXT = {
  stalemate: 'Stalemate! You may cast a spell to keep the game going.',
  kingLost: 'Your king is gone! Cast a spell to bring it back, or you lose.',
  bothKings: 'Both kings were destroyed! Bring yours back to win, or the game is a draw.',
}
const PIECE_NAMES = { p: 'Pawn', n: 'Knight', b: 'Bishop', r: 'Rook', q: 'Queen', k: 'King' }

// Counts down from `seconds` while `active`, calling `onDone` at zero. Restarts when `resetKey` changes.
function useCountdown(active, seconds, onDone, resetKey) {
  const [left, setLeft] = useState(seconds)
  useEffect(() => {
    if (!active) return
    setLeft(seconds)
    const started = Date.now()
    const timer = setInterval(() => {
      const remaining = seconds - Math.floor((Date.now() - started) / 1000)
      setLeft(Math.max(0, remaining))
      if (remaining <= 0) {
        clearInterval(timer)
        onDone()
      }
    }, 250)
    return () => clearInterval(timer)
    // onDone changes identity every render; the reset key decides when to restart.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, seconds, resetKey])
  return left
}

// What the side to move can do besides moving: end the turn, finish aiming a spell, or decide
// whether to undo a game-ending result.
function TurnControls() {
  const game = useGameStore((s) => s.game)
  const players = useGameStore((s) => s.players)
  const targeting = useGameStore((s) => s.targeting)
  const notice = useGameStore((s) => s.notice)
  const store = useGameStore.getState

  const actor = game.window ? game.window.player : game.turn
  const human = players[actor].type !== 'bot' && !game.result
  const ti = game.turnInfo
  const endable = human && !game.window && canEndTurn(game)
  const left = game.result || game.window ? 0 : movesRemaining(game)

  // Resurrection alone: the turn ends by itself after 30 seconds without a move.
  const resurrectionTimer =
    endable && ti.movesMade === 0 && ti.spellsCast.length === 1 && ti.spellsCast[0] === 'resurrection' &&
    !inCheck(game, game.board, game.turn)
  const resurrectionLeft = useCountdown(resurrectionTimer, WINDOW_SECONDS, () => store().endTurn(), game)
  const windowLeft = useCountdown(human && !!game.window, WINDOW_SECONDS, () => store().acceptResult(), game.window)

  const step = useMemo(
    () => (targeting && !targeting.needsPromotion ? spellStepOptions(game, targeting.spell, targeting.params) : null),
    [game, targeting]
  )

  return (
    <div className="turn-controls">
      {notice && <p className="notice">{notice}</p>}

      {human && game.window && (
        <div className="decision">
          <p>{WINDOW_TEXT[game.window.kind]}</p>
          <p className="timer">{windowLeft}s</p>
          <button type="button" className="big-button" onClick={() => store().acceptResult()}>
            Accept the result
          </button>
        </div>
      )}

      {targeting && (
        <div className="aiming-bar">
          <span>
            <strong>{SPELLS[targeting.spell].name}:</strong>{' '}
            {targeting.needsPromotion ? 'Choose a piece to promote to' : step?.step.prompt}
          </span>
          {step?.step.kind === 'grave' && (
            <div className="choices">
              {step.options.map((id) => {
                const entry = game.graveyard[game.turn].find((e) => e.piece.id === id)
                return (
                  <button key={id} type="button" title={PIECE_NAMES[entry.piece.t]} onClick={() => store().chooseTarget(id)}>
                    <Piece piece={entry.piece} />
                  </button>
                )
              })}
              {step.options.length === 0 && <em>None can come back right now.</em>}
            </div>
          )}
          {step?.step.kind === 'shapeType' && (
            <div className="choices">
              {step.options.map((t) => (
                <button key={t} type="button" title={PIECE_NAMES[t]} onClick={() => store().chooseTarget(t)}>
                  <Piece piece={{ c: game.turn, t }} />
                </button>
              ))}
            </div>
          )}
          {targeting.needsPromotion && (
            <div className="choices">
              {['q', 'r', 'b', 'n'].map((t) => (
                <button key={t} type="button" title={PIECE_NAMES[t]} onClick={() => store().choosePromotion(t)}>
                  <Piece piece={{ c: game.turn, t }} />
                </button>
              ))}
            </div>
          )}
          <button type="button" className="small-button" onClick={() => store().cancelTargeting()}>
            Cancel
          </button>
        </div>
      )}

      {human && !game.window && !targeting && (ti.twoCount > 0 || endable) && (
        <div className="turn-bar">
          {ti.twoCount > 0 && left > 0 && (
            <span>
              {SIDE_NAMES[game.turn]}: {left} move{left === 1 ? '' : 's'} left this turn
            </span>
          )}
          {endable && (
            <button type="button" className="big-button primary" onClick={() => store().endTurn()}>
              End turn{resurrectionTimer ? ` (${resurrectionLeft}s)` : ''}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export default TurnControls
