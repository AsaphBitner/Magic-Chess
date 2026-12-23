import { useEffect, useRef } from 'react'
import { useGameStore } from '../store/useGameStore'
import './MoveList.css'

function resultText(result) {
  if (!result) return null
  if (result.reason === 'aborted') return 'Aborted'
  if (result.winner === 'w') return '1–0'
  if (result.winner === 'b') return '0–1'
  return '½–½'
}

// A turn's moves as text. Spells aren't written down; a turn with no move shows a dash, and a turn
// undone by Turn Back Time is left blank.
const turnText = (turn) => (turn ? turn.moves.join(' ') || '—' : '')

// The game's moves in algebraic notation, one numbered row per White–Black pair of turns.
function MoveList() {
  const game = useGameStore((s) => s.game)
  const listRef = useRef(null)

  // Finished turns, plus the current one if it has a move so far.
  const played = [...game.turns]
  if (game.turnInfo?.moves.length && !game.result) {
    played.push({ color: game.turn, moves: game.turnInfo.moves, current: true })
  }
  // Keep White in the first column and Black in the second: a game set up with Black to move, or a
  // player moving again after Turn Back Time, leaves an empty cell.
  const turns = []
  for (const turn of played) {
    if (turn.color !== (turns.length % 2 === 0 ? 'w' : 'b')) turns.push(null)
    turns.push(turn)
  }

  // Keep the latest move in view without scrolling the page itself.
  useEffect(() => {
    const list = listRef.current
    if (list) list.scrollTop = list.scrollHeight
  }, [turns.length, game])

  const rows = []
  for (let i = 0; i < turns.length; i += 2) rows.push({ number: i / 2 + 1, white: turns[i], black: turns[i + 1] })
  const last = turns.length - 1

  return (
    <section className="move-list" aria-label="Moves">
      <h2>Moves</h2>
      <ol ref={listRef}>
        {rows.length === 0 && <li className="empty">No moves yet</li>}
        {rows.map((row, r) => (
          <li key={row.number}>
            <span className="move-number">{row.number}.</span>
            <span className={r * 2 === last ? 'move latest' : 'move'}>{turnText(row.white)}</span>
            <span className={r * 2 + 1 === last ? 'move latest' : 'move'}>{turnText(row.black)}</span>
          </li>
        ))}
        {game.result && <li className="result">{resultText(game.result)}</li>}
      </ol>
    </section>
  )
}

export default MoveList
