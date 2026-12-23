import { useEffect, useMemo, useRef, useState } from 'react'
import { useGameStore } from '../store/useGameStore'
import { activeConditions } from '../magic/describe'
import {
  armorOf,
  findKing,
  inCheck,
  isFrozen,
  isGhost,
  legalMovesFrom,
  mineAt,
  movableAt,
  sameSquare,
  spellStepOptions,
} from '../magic/engine'
import './Chessboard.css'

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']
const INDICES = [0, 1, 2, 3, 4, 5, 6, 7]
const PROMOTION_CHOICES = ['q', 'r', 'b', 'n']
const BOARD_STEPS = ['ownPiece', 'enemyPiece', 'anyPiece', 'emptySquare', 'square', 'snipeTarget', 'adjacent']

// Solid glyphs for both colors (CSS colors them); ︎ stops Windows from drawing emoji.
const GLYPHS = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }
const glyphOf = (piece) => GLYPHS[piece.t] + '︎'

// Board row 0 is rank 8, row 7 is rank 1; col 0 is file a.
const rankOf = (row) => 8 - row
const squareName = (row, col) => FILES[col] + rankOf(row)
// a1 (row 7, col 0) must be dark → dark when row + col is odd.
const isDark = (row, col) => (row + col) % 2 === 1

// People can't move during a bot's turn, or while a game-ending result waits on a spell.
const humanCanMove = (s) => !s.game.result && !s.game.window && s.players[s.game.turn].type !== 'bot'

// How far (px) the pointer must travel before a press becomes a drag.
const DRAG_THRESHOLD = 4
// PointerEvent.buttons bits for the right (2) and middle (4) buttons.
const RIGHT_OR_MIDDLE = 2 | 4

function squareAt(x, y) {
  const el = document.elementFromPoint(x, y)?.closest('[data-row]')
  return el ? { row: Number(el.dataset.row), col: Number(el.dataset.col) } : null
}

// The squares a spell being aimed may target next, or null if its next choice isn't a square.
function targetSquares(game, targeting) {
  if (!targeting || targeting.needsPromotion) return null
  const next = spellStepOptions(game, targeting.spell, targeting.params)
  return next && BOARD_STEPS.includes(next.step.kind) ? next.options : null
}

// Small icons on a piece under a spell effect, so both players can see it at a glance.
export function Badges({ game, piece }) {
  const icons = [
    isFrozen(game, piece) && ['frozen', '❄'],
    armorOf(game, piece) && ['armored', '🛡'],
    isGhost(game, piece) && ['ghosted', '👻'],
  ].filter(Boolean)
  if (!icons.length) return null
  return (
    <span className="badges" aria-label={icons.map(([kind]) => kind).join(', ')}>
      {icons.map(([kind, icon]) => (
        <span key={kind} className={`badge ${kind}`}>
          {icon}
        </span>
      ))}
    </span>
  )
}

export function Piece({ piece, className = '', style }) {
  return (
    <span className={`piece ${piece.c === 'w' ? 'white' : 'black'} ${className}`} style={style}>
      {glyphOf(piece)}
    </span>
  )
}

function Chessboard() {
  const flipped = useGameStore((s) => s.flipped)
  const game = useGameStore((s) => s.game)
  const selected = useGameStore((s) => s.selected)
  const targeting = useGameStore((s) => s.targeting)
  const { board, turn } = game

  // Visual drag state: { from, piece, x, y, over }
  const [drag, setDrag] = useState(null)
  // Square of a movable piece under a held-down button, before any drag starts
  const [pressedFrom, setPressedFrom] = useState(null)
  // Pawn move waiting for the player to pick a piece: { from, to, color }
  const [promotion, setPromotion] = useState(null)
  // Current left-button press: { from, piece, startX, startY, pointerId, dragging }
  const pressRef = useRef(null)
  const promotionRef = useRef(null)
  // Swallow the context menu that follows a right-click used to cancel.
  const suppressMenuRef = useRef(false)

  useEffect(() => {
    const store = useGameStore.getState

    const openPromotion = (value) => {
      promotionRef.current = value
      setPromotion(value)
    }
    const cancelDrag = () => {
      pressRef.current = null
      setPressedFrom(null)
      setDrag(null)
    }
    const cancelAll = () => {
      cancelDrag()
      openPromotion(null)
      store().clearSelection()
      store().cancelTargeting()
    }
    const isBusy = () =>
      pressRef.current !== null ||
      promotionRef.current !== null ||
      store().selected !== null ||
      store().targeting !== null

    // Promotions wait for the picker; everything else plays immediately.
    const tryMove = (from, to) => {
      const s = store()
      const move = legalMovesFrom(s.game, from).find((m) => sameSquare(m.to, to))
      if (!move) return false
      const mover = movableAt(s.game, from)
      if (move.ontoGhost && mover.t === 'k') {
        // eslint-disable-next-line no-alert
        if (!window.confirm('Your king will be destroyed when the ghost turns solid, and you will lose. Move anyway?')) {
          s.clearSelection()
          return true
        }
      }
      if (move.promotion) {
        s.clearSelection()
        openPromotion({ from, to, color: s.game.turn })
      } else {
        s.movePiece(from, to)
      }
      return true
    }

    const handleClick = (sq) => {
      const s = store()
      if (s.targeting) {
        const options = targetSquares(s.game, s.targeting)
        if (options?.some((o) => sameSquare(o, sq))) s.chooseTarget(sq)
        return
      }
      if (!humanCanMove(s)) return
      const piece = movableAt(s.game, sq)
      const ownPiece = piece && piece.c === s.game.turn
      if (s.selected) {
        if (sameSquare(s.selected, sq)) s.clearSelection()
        else if (tryMove(s.selected, sq)) return
        else if (ownPiece) s.selectSquare(sq.row, sq.col)
        else s.clearSelection()
      } else if (ownPiece) {
        s.selectSquare(sq.row, sq.col)
      }
    }

    // Right/middle press with nothing else held (e.g. while a piece is selected).
    // A press *during* a left-button drag arrives as a pointermove instead — see below.
    const onPointerDown = (e) => {
      if (e.button === 0) {
        // A left click anywhere off the board drops a pending click-move.
        if (store().selected && !e.target.closest?.('.board')) store().clearSelection()
        return
      }
      if (!isBusy()) return
      e.preventDefault()
      if (e.button === 2) suppressMenuRef.current = true
      cancelAll()
    }

    const onPointerMove = (e) => {
      const press = pressRef.current
      if (!press || e.pointerId !== press.pointerId) return

      if (e.buttons & RIGHT_OR_MIDDLE) {
        if (e.buttons & 2) suppressMenuRef.current = true
        cancelAll()
        return
      }

      if (!press.dragging) {
        if (!press.piece) return
        const dist = Math.hypot(e.clientX - press.startX, e.clientY - press.startY)
        if (dist < DRAG_THRESHOLD) return
        press.dragging = true
        store().clearSelection()
      }

      setDrag({
        from: press.from,
        piece: press.piece,
        x: e.clientX,
        y: e.clientY,
        over: squareAt(e.clientX, e.clientY),
      })
    }

    const onPointerUp = (e) => {
      const press = pressRef.current
      if (!press || e.pointerId !== press.pointerId) return
      pressRef.current = null
      setPressedFrom(null)

      if (press.dragging) {
        setDrag(null)
        // Illegal drops (off the board, back on the origin, ...) snap back,
        // with no selection left behind.
        const target = squareAt(e.clientX, e.clientY)
        if (!target || !tryMove(press.from, target)) store().clearSelection()
      } else {
        handleClick(press.from)
      }
    }

    const onKeyDown = (e) => {
      if (e.key === 'Escape' && isBusy()) cancelAll()
    }

    const onContextMenu = (e) => {
      if (suppressMenuRef.current || pressRef.current) {
        e.preventDefault()
        suppressMenuRef.current = false
      }
    }

    const onVisibilityChange = () => {
      if (document.hidden) cancelDrag()
    }

    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', cancelDrag)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('contextmenu', onContextMenu)
    window.addEventListener('blur', cancelDrag)
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('pointercancel', cancelDrag)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('contextmenu', onContextMenu)
      window.removeEventListener('blur', cancelDrag)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [])

  const onBoardPointerDown = (e) => {
    if (e.button !== 0) return
    const sq = squareAt(e.clientX, e.clientY)
    if (!sq) return
    e.preventDefault() // no text selection or native image drag
    const state = useGameStore.getState()
    const piece = movableAt(state.game, sq)
    // Only a human side to move can drag, only while the game is on, and not while aiming a spell.
    const movable = !state.targeting && humanCanMove(state) && piece && piece.c === state.game.turn
    if (movable) setPressedFrom(sq) // show its legal moves right away
    pressRef.current = {
      from: sq,
      piece: movable ? piece : null,
      startX: e.clientX,
      startY: e.clientY,
      pointerId: e.pointerId,
      dragging: false,
    }
  }

  const choosePromotion = (type) => {
    useGameStore.getState().movePiece(promotion.from, promotion.to, type)
    promotionRef.current = null
    setPromotion(null)
  }
  const cancelPromotion = () => {
    promotionRef.current = null
    setPromotion(null)
  }

  // Squares the dragged, pressed or selected piece may move to.
  const activeFrom = drag?.from ?? pressedFrom ?? selected
  const targets = useMemo(
    () => (activeFrom ? legalMovesFrom(game, activeFrom).map((m) => m.to) : []),
    [activeFrom, game]
  )
  const spellTargets = useMemo(() => targetSquares(game, targeting), [game, targeting])
  const checkedKing = inCheck(game, board, turn) ? findKing(board, turn) : null
  const sitters = game.turnInfo?.sitters ?? {}

  // Spell effects on squares, explained when hovered, and the squares of the latest spell cast,
  // highlighted until the end of the following turn.
  const castLog = useGameStore((s) => s.castLog)
  const effectNotes = useMemo(() => {
    const notes = {}
    for (const c of activeConditions(game)) {
      for (const sq of c.squares ?? []) {
        const key = `${sq.row},${sq.col}`
        notes[key] = notes[key] ? `${notes[key]}\n${c.text}` : c.text
      }
    }
    return notes
  }, [game])
  const lastCast = castLog.at(-1)
  const castMarks = lastCast && lastCast.turn >= game.turns.length - 1 ? lastCast.squares : []

  // Flipping reverses both axes, so a1 ends up top-right.
  const rows = flipped ? [...INDICES].reverse() : INDICES
  const cols = flipped ? [...INDICES].reverse() : INDICES

  const pieceClasses = (piece) =>
    [
      isFrozen(game, piece) && 'frozen',
      armorOf(game, piece) && 'armored',
      isGhost(game, piece) && 'ghost',
    ]
      .filter(Boolean)
      .join(' ')

  return (
    <div className="board-frame">
      <div className="rank-labels">
        {rows.map((row) => (
          <span key={row}>{rankOf(row)}</span>
        ))}
      </div>

      <div
        className={`board${spellTargets ? ' aiming' : ''}`}
        onPointerDown={onBoardPointerDown}
        onContextMenu={(e) => e.preventDefault()}
      >
        {rows.map((row) =>
          cols.map((col) => {
            const sq = { row, col }
            const piece = board[row][col]
            const sitter = sitters[`${row},${col}`]
            const classes = [
              'square',
              isDark(row, col) ? 'dark' : 'light',
              sameSquare(selected, sq) && 'selected',
              targets.some((t) => sameSquare(t, sq)) && 'legal',
              spellTargets?.some((t) => sameSquare(t, sq)) && 'spell-target',
              sameSquare(checkedKing, sq) && 'in-check',
              drag && sameSquare(drag.over, sq) && 'drop-target',
              castMarks.some((t) => sameSquare(t, sq)) && 'last-cast',
            ]
            const note = effectNotes[`${row},${col}`]
            return (
              <div
                key={squareName(row, col)}
                className={classes.filter(Boolean).join(' ')}
                data-square={squareName(row, col)}
                data-row={row}
                data-col={col}
                title={note}
              >
                {mineAt(game, sq) && <span className="mine" />}
                {piece && (
                  <Piece
                    piece={piece}
                    className={`${pieceClasses(piece)} ${
                      (drag && sameSquare(drag.from, sq) && !sitter) || sitter ? 'origin' : ''
                    }`}
                  />
                )}
                {piece && <Badges game={game} piece={piece} />}
                {sitter && (
                  <Piece
                    piece={sitter}
                    className={`sitter ${drag && sameSquare(drag.from, sq) ? 'origin' : ''}`}
                  />
                )}
              </div>
            )
          })
        )}
      </div>

      {promotion && (
        <div className="promotion-backdrop" onPointerDown={cancelPromotion}>
          <div className="promotion-picker" onPointerDown={(e) => e.stopPropagation()}>
            <span>Promote to</span>
            <div>
              {PROMOTION_CHOICES.map((type) => (
                <button key={type} type="button" onClick={() => choosePromotion(type)}>
                  <Piece piece={{ c: promotion.color, t: type }} />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="file-labels">
        {cols.map((col) => (
          <span key={col}>{FILES[col]}</span>
        ))}
      </div>

      {drag && (
        <Piece
          piece={drag.piece}
          className="dragged"
          style={{ left: drag.x, top: drag.y }}
        />
      )}
    </div>
  )
}

export default Chessboard
