// Standard chess rules.
//
// A "position" is { board, turn, castling, enPassant, halfmoveClock }:
//   board         8x8 array, row 0 = rank 8, col 0 = file a; cells are null or 'wp', 'bk', ...
//   turn          'w' | 'b'
//   castling      { wK, wQ, bK, bQ } — remaining castling rights
//   enPassant     { row, col } of the square a pawn just skipped, or null
//   halfmoveClock moves since the last pawn move or capture (for the fifty-move rule)
//
// A move is { from, to } plus optional flags: double, enPassant, castle ('K' | 'Q'), promotion.

const KNIGHT_STEPS = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]
const KING_STEPS = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]]
const ROOK_DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]]
const BISHOP_DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]]
const SLIDES = { r: ROOK_DIRS, b: BISHOP_DIRS, q: [...ROOK_DIRS, ...BISHOP_DIRS] }

export const opponent = (color) => (color === 'w' ? 'b' : 'w')
const inBounds = (row, col) => row >= 0 && row < 8 && col >= 0 && col < 8
const pawnDir = (color) => (color === 'w' ? -1 : 1)
const homeRow = (color) => (color === 'w' ? 7 : 0)

export function isAttacked(board, row, col, by) {
  // A pawn of `by` attacks this square from one row "behind" it.
  const pawnRow = row - pawnDir(by)
  for (const dc of [-1, 1]) {
    if (inBounds(pawnRow, col + dc) && board[pawnRow][col + dc] === by + 'p') return true
  }
  for (const [dr, dc] of KNIGHT_STEPS) {
    const r = row + dr, c = col + dc
    if (inBounds(r, c) && board[r][c] === by + 'n') return true
  }
  for (const [dr, dc] of KING_STEPS) {
    const r = row + dr, c = col + dc
    if (inBounds(r, c) && board[r][c] === by + 'k') return true
  }
  const slidesHit = (dirs, types) =>
    dirs.some(([dr, dc]) => {
      for (let r = row + dr, c = col + dc; inBounds(r, c); r += dr, c += dc) {
        const piece = board[r][c]
        if (piece) return piece[0] === by && types.includes(piece[1])
      }
      return false
    })
  return slidesHit(ROOK_DIRS, 'rq') || slidesHit(BISHOP_DIRS, 'bq')
}

export function findKing(board, color) {
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      if (board[row][col] === color + 'k') return { row, col }
    }
  }
  return null
}

export function inCheck(board, color) {
  const king = findKing(board, color)
  return king !== null && isAttacked(board, king.row, king.col, opponent(color))
}

// Moves that follow each piece's movement rules, ignoring whether they leave the king in check.
function pseudoMoves(position, from) {
  const { board, castling, enPassant } = position
  const piece = board[from.row][from.col]
  if (!piece) return []
  const color = piece[0]
  const enemy = opponent(color)
  const moves = []
  const add = (row, col, flags = {}) => moves.push({ from, to: { row, col }, ...flags })
  const canLand = (r, c) => inBounds(r, c) && (!board[r][c] || board[r][c][0] === enemy)

  switch (piece[1]) {
    case 'p': {
      const dir = pawnDir(color)
      const r1 = from.row + dir
      const promotion = r1 === homeRow(enemy)
      if (inBounds(r1, from.col) && !board[r1][from.col]) {
        add(r1, from.col, { promotion })
        const startRow = homeRow(color) + dir
        if (from.row === startRow && !board[r1 + dir][from.col]) {
          add(r1 + dir, from.col, { double: true })
        }
      }
      for (const dc of [-1, 1]) {
        const c = from.col + dc
        if (!inBounds(r1, c)) continue
        const target = board[r1][c]
        if (target && target[0] === enemy) add(r1, c, { promotion })
        else if (enPassant && enPassant.row === r1 && enPassant.col === c) add(r1, c, { enPassant: true })
      }
      break
    }
    case 'n':
      for (const [dr, dc] of KNIGHT_STEPS) {
        if (canLand(from.row + dr, from.col + dc)) add(from.row + dr, from.col + dc)
      }
      break
    case 'k': {
      for (const [dr, dc] of KING_STEPS) {
        if (canLand(from.row + dr, from.col + dc)) add(from.row + dr, from.col + dc)
      }
      const home = homeRow(color)
      if (from.row !== home || from.col !== 4 || inCheck(board, color)) break
      const empty = (...cols) => cols.every((c) => !board[home][c])
      const safe = (...cols) => cols.every((c) => !isAttacked(board, home, c, enemy))
      if (castling[color + 'K'] && board[home][7] === color + 'r' && empty(5, 6) && safe(5, 6)) {
        add(home, 6, { castle: 'K' })
      }
      if (castling[color + 'Q'] && board[home][0] === color + 'r' && empty(1, 2, 3) && safe(2, 3)) {
        add(home, 2, { castle: 'Q' })
      }
      break
    }
    default:
      for (const [dr, dc] of SLIDES[piece[1]]) {
        for (let r = from.row + dr, c = from.col + dc; inBounds(r, c); r += dr, c += dc) {
          if (!board[r][c]) {
            add(r, c)
            continue
          }
          if (board[r][c][0] === enemy) add(r, c)
          break
        }
      }
  }
  return moves
}

function boardAfter(board, move, promotion = 'q') {
  const { from, to } = move
  const next = board.map((r) => [...r])
  const piece = next[from.row][from.col]
  next[from.row][from.col] = null
  if (move.enPassant) next[from.row][to.col] = null
  if (move.castle) {
    const [rookFrom, rookTo] = move.castle === 'K' ? [7, 5] : [0, 3]
    next[from.row][rookTo] = next[from.row][rookFrom]
    next[from.row][rookFrom] = null
  }
  next[to.row][to.col] = move.promotion ? piece[0] + promotion : piece
  return next
}

export function legalMoves(position, from) {
  const piece = position.board[from.row][from.col]
  if (!piece || piece[0] !== position.turn) return []
  return pseudoMoves(position, from).filter((m) => !inCheck(boardAfter(position.board, m), piece[0]))
}

function hasAnyLegalMove(position) {
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      if (legalMoves(position, { row, col }).length > 0) return true
    }
  }
  return false
}

// Returns { position, captured } after playing a legal move.
export function makeMove(position, move, promotion = 'q') {
  const { board, turn, castling, halfmoveClock } = position
  const { from, to } = move
  const piece = board[from.row][from.col]
  const captured = move.enPassant ? board[from.row][to.col] : board[to.row][to.col]

  const rights = { ...castling }
  if (piece[1] === 'k') rights[turn + 'K'] = rights[turn + 'Q'] = false
  // Anything leaving or landing on a corner kills that corner's castling right.
  const corners = { '7,0': 'wQ', '7,7': 'wK', '0,0': 'bQ', '0,7': 'bK' }
  for (const sq of [from, to]) {
    const right = corners[`${sq.row},${sq.col}`]
    if (right) rights[right] = false
  }

  return {
    position: {
      board: boardAfter(board, move, promotion),
      turn: opponent(turn),
      castling: rights,
      enPassant: move.double ? { row: (from.row + to.row) / 2, col: from.col } : null,
      halfmoveClock: piece[1] === 'p' || captured ? 0 : halfmoveClock + 1,
    },
    captured,
  }
}

// Identifies a position for the repetition rule.
export function positionKey({ board, turn, castling, enPassant }) {
  const cells = board.map((r) => r.map((p) => p || '..').join('')).join('/')
  const rights = ['wK', 'wQ', 'bK', 'bQ'].filter((k) => castling[k]).join('')
  // The en-passant square only matters if a pawn could actually capture there.
  let ep = '-'
  if (enPassant) {
    const pawnRow = enPassant.row - pawnDir(turn)
    const capturable = [-1, 1].some(
      (dc) => inBounds(pawnRow, enPassant.col + dc) && board[pawnRow][enPassant.col + dc] === turn + 'p'
    )
    if (capturable) ep = `${enPassant.row},${enPassant.col}`
  }
  return `${cells} ${turn} ${rights || '-'} ${ep}`
}

function insufficientMaterial(board) {
  const minors = []
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = board[row][col]
      if (!piece || piece[1] === 'k') continue
      if ('pqr'.includes(piece[1])) return false
      minors.push({ type: piece[1], shade: (row + col) % 2 })
    }
  }
  if (minors.length <= 1) return true
  // Only bishops, all on the same square color: no mate is possible.
  return minors.every((m) => m.type === 'b' && m.shade === minors[0].shade)
}

// Returns null while the game goes on, otherwise { winner: 'w' | 'b' | null, reason }.
export function gameResult(position, repetitions) {
  if (!hasAnyLegalMove(position)) {
    return inCheck(position.board, position.turn)
      ? { winner: opponent(position.turn), reason: 'checkmate' }
      : { winner: null, reason: 'stalemate' }
  }
  if (insufficientMaterial(position.board)) return { winner: null, reason: 'insufficient material' }
  if (repetitions >= 3) return { winner: null, reason: 'threefold repetition' }
  if (position.halfmoveClock >= 100) return { winner: null, reason: 'the fifty-move rule' }
  return null
}
