import { useEffect, useMemo, useRef, useState } from 'react'
import { useGameStore } from '../store/useGameStore'
import { findKing, inCheck, legalMoves } from '../chess/rules'
import './Chessboard.css'

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']
const INDICES = [0, 1, 2, 3, 4, 5, 6, 7]
const PROMOTION_CHOICES = ['q', 'r', 'b', 'n']

// Solid glyphs for both colors (CSS colors them); ︎ stops Windows from drawing emoji.
const GLYPHS = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }
const glyphOf = (piece) => GLYPHS[piece[1]] + '︎'

// Board row 0 is rank 8, row 7 is rank 1; col 0 is file a.
const rankOf = (row) => 8 - row
const squareName = (row, col) => FILES[col] + rankOf(row)
// a1 (row 7, col 0) must be dark → dark when row + col is odd.
const isDark = (row, col) => (row + col) % 2 === 1

const sameSquare = (a, b) => a && b && a.row === b.row && a.col === b.col

// How far (px) the pointer must travel before a press becomes a drag.
const DRAG_THRESHOLD = 4
// PointerEvent.buttons bits for the right (2) and middle (4) buttons.
const RIGHT_OR_MIDDLE = 2 | 4

function squareAt(x, y) {
  const el = document.elementFromPoint(x, y)?.closest('[data-row]')
  return el ? { row: Number(el.dataset.row), col: Number(el.dataset.col) } : null
}

function Piece({ piece, className = '', style }) {
  return (
    <span
      className={`piece ${piece[0] === 'w' ? 'white' : 'black'} ${className}`}
      style={style}
    >
      {glyphOf(piece)}
    </span>
  )
}

function Chessboard() {
  const flipped = useGameStore((s) => s.flipped)
  const board = useGameStore((s) => s.board)
  const turn = useGameStore((s) => s.turn)
  const castling = useGameStore((s) => s.castling)
  const enPassant = useGameStore((s) => s.enPassant)
  const selected = useGameStore((s) => s.selected)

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
    }
    const isBusy = () =>
      pressRef.current !== null || promotionRef.current !== null || store().selected !== null

    // Promotions wait for the picker; everything else plays immediately.
    const tryMove = (from, to) => {
      const s = store()
      const move = legalMoves(s, from).find((m) => sameSquare(m.to, to))
      if (!move) return false
      if (move.promotion) {
        s.clearSelection()
        openPromotion({ from, to, color: s.turn })
      } else {
        s.movePiece(from, to)
      }
      return true
    }

    const handleClick = (sq) => {
      const s = store()
      if (s.result) return
      const piece = s.board[sq.row][sq.col]
      const ownPiece = piece && piece[0] === s.turn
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
    const { result } = useGameStore.getState()
    const piece = board[sq.row][sq.col]
    // Only the side to move can drag, and only while the game is on.
    const movable = !result && piece && piece[0] === turn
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
    () =>
      activeFrom
        ? legalMoves({ board, turn, castling, enPassant }, activeFrom).map((m) => m.to)
        : [],
    [activeFrom, board, turn, castling, enPassant]
  )
  const checkedKing = inCheck(board, turn) ? findKing(board, turn) : null

  // Flipping reverses both axes, so a1 ends up top-right.
  const rows = flipped ? [...INDICES].reverse() : INDICES
  const cols = flipped ? [...INDICES].reverse() : INDICES

  return (
    <div className="board-frame">
      <div className="rank-labels">
        {rows.map((row) => (
          <span key={row}>{rankOf(row)}</span>
        ))}
      </div>

      <div
        className="board"
        onPointerDown={onBoardPointerDown}
        onContextMenu={(e) => e.preventDefault()}
      >
        {rows.map((row) =>
          cols.map((col) => {
            const sq = { row, col }
            const piece = board[row][col]
            const classes = [
              'square',
              isDark(row, col) ? 'dark' : 'light',
              sameSquare(selected, sq) && 'selected',
              targets.some((t) => sameSquare(t, sq)) && 'legal',
              sameSquare(checkedKing, sq) && 'in-check',
              drag && sameSquare(drag.over, sq) && 'drop-target',
            ]
            return (
              <div
                key={squareName(row, col)}
                className={classes.filter(Boolean).join(' ')}
                data-square={squareName(row, col)}
                data-row={row}
                data-col={col}
              >
                {piece && (
                  <Piece
                    piece={piece}
                    className={drag && sameSquare(drag.from, sq) ? 'origin' : ''}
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
                  <Piece piece={promotion.color + type} />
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
