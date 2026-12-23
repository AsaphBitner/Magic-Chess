import { armorOf, findKing, inCheck, isFrozen, isGhost, mineAt, sameSquare } from '../magic/engine'
import { Badges, Piece } from './Chessboard'
import './Chessboard.css'

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']
const INDICES = [0, 1, 2, 3, 4, 5, 6, 7]

// A board that only shows a position (for replays): pieces, mines and spell effects, with
// `marks` outlined. Nothing can be moved.
function BoardView({ game, flipped = false, marks = [] }) {
  const rows = flipped ? [...INDICES].reverse() : INDICES
  const cols = flipped ? [...INDICES].reverse() : INDICES
  const checkedKing = !game.result && inCheck(game, game.board, game.turn) ? findKing(game.board, game.turn) : null
  const sitters = game.turnInfo?.sitters ?? {}

  return (
    <div className="board-frame view-only">
      <div className="rank-labels">
        {rows.map((row) => (
          <span key={row}>{8 - row}</span>
        ))}
      </div>
      <div className="board">
        {rows.map((row) =>
          cols.map((col) => {
            const sq = { row, col }
            const piece = game.board[row][col]
            const sitter = sitters[`${row},${col}`]
            const classes = [
              'square',
              (row + col) % 2 ? 'dark' : 'light',
              sameSquare(checkedKing, sq) && 'in-check',
              marks.some((m) => sameSquare(m, sq)) && 'last-cast',
            ]
            const effects = piece
              ? [isFrozen(game, piece) && 'frozen', armorOf(game, piece) && 'armored', isGhost(game, piece) && 'ghost']
              : []
            return (
              <div key={`${row},${col}`} className={classes.filter(Boolean).join(' ')}>
                {mineAt(game, sq) && <span className="mine" />}
                {piece && (
                  <Piece piece={piece} className={`${effects.filter(Boolean).join(' ')} ${sitter ? 'origin' : ''}`} />
                )}
                {piece && <Badges game={game} piece={piece} />}
                {sitter && <Piece piece={sitter} className="sitter" />}
              </div>
            )
          })
        )}
      </div>
      <div className="file-labels">
        {cols.map((col) => (
          <span key={col}>{FILES[col]}</span>
        ))}
      </div>
    </div>
  )
}

export default BoardView
