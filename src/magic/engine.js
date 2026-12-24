// Magic Chess rules engine: standard chess plus the spells decided in RULINGS.md.
//
// Everything is a pure function over plain, serializable state. Actions (playMove, castSpell,
// endTurn, acceptResult) return a new state and throw RuleError when not allowed.
//
// State:
//   board          8x8, row 0 = rank 8, col 0 = file a. Cells are null or a piece:
//                  { id, c: 'w'|'b', t: 'p'|'n'|'b'|'r'|'q'|'k', originalType, origin: {row,col},
//                    moved (it can no longer double-step / castle), back (a pawn that stepped back) }
//   turn           'w' | 'b'
//   castling       { wK, wQ, bK, bQ }
//   enPassant      { row, col, pawnId, color } — the square a pawn just skipped — or null
//   halfmoveClock  for the fifty-move rule
//   mines          [{ row, col, owner }]
//   graveyard      { w: [{ piece, lastSquare }], b: [...] } — lost pieces, for Resurrection
//   effects        { w: { backwardTaking, queenKnight, earlyPromotion, backwardWalking }, b: {...} }
//   temp           temporary effects: { kind: 'freeze', pieceId, owner } (until the owner's turn
//                  ends), { kind: 'armor', pieceId, caster } (until the caster's next turn starts),
//                  { kind: 'block', target } (until the target's turn ends)
//   hands          { w: [spellId], b: [spellId] }
//   infinite       { w, b }: true for a side whose cards are never used up (practice against bots)
//   paidDraw       { w, b }: true if that side may cast Pay to Draw, or the reason it can't (the
//                  app decides: accounts, ChessBucks, once a day). Missing means allowed.
//   turnInfo       the current turn: spells cast, moves made and allowed, ghosts, Off the edge, ...
//   turns          finished turns, for the move list: [{ color, moves: [san], spells: [spellId] }]
//   window         { kind: 'stalemate' | 'kingLost' | 'bothKings', player } while the player may
//                  still cast a spell that undoes a game-ending result
//   result         null, or { winner: 'w' | 'b' | null, reason }
//   turnStartSnapshot / lastTurn  what Turn Back Time restores

import { SPELLS } from './spells.js'

export class RuleError extends Error {
  constructor(message, code) {
    super(message)
    this.code = code // 'promotion' when a promotion choice is still needed
  }
}
const fail = (message, code) => {
  throw new RuleError(message, code)
}

export const opponent = (c) => (c === 'w' ? 'b' : 'w')
export const homeRow = (c) => (c === 'w' ? 7 : 0)
export const pawnDir = (c) => (c === 'w' ? -1 : 1)
export const inBounds = (row, col) => row >= 0 && row < 8 && col >= 0 && col < 8
export const sameSquare = (a, b) => !!a && !!b && a.row === b.row && a.col === b.col
const key = ({ row, col }) => `${row},${col}`
const fromKey = (k) => {
  const [row, col] = k.split(',').map(Number)
  return { row, col }
}

export const FILES = 'abcdefgh'
export const squareName = ({ row, col }) => FILES[col] + (8 - row)
export const VALUES = { p: 1, n: 3, b: 3.2, r: 5, q: 9, k: 0 }
const PIECE_LETTERS = { n: 'N', b: 'B', r: 'R', q: 'Q', k: 'K' }
const PROMOTION_TYPES = ['q', 'r', 'b', 'n']
const BACK_RANK = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r']
const KNIGHT = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]
const KING = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]]
const ROOK_DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]]
const BISHOP_DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]]
const SLIDES = { r: ROOK_DIRS, b: BISHOP_DIRS, q: [...ROOK_DIRS, ...BISHOP_DIRS] }
const NO_EFFECTS = { backwardTaking: false, queenKnight: false, earlyPromotion: false, backwardWalking: false }

const newPiece = (id, c, t, origin, moved = false) => ({
  id, c, t, originalType: t, origin, moved, back: false,
})

// ---------------------------------------------------------------------------------------------
// Creating and copying state

// A new game from the standard start, or from `fen` (piece placement, side, castling) for tests.
export function createGame({ hands = { w: [], b: [] }, infinite = {}, paidDraw = {}, fen } = {}) {
  const board = Array.from({ length: 8 }, () => Array(8).fill(null))
  let turn = 'w'
  let castling = { wK: true, wQ: true, bK: true, bQ: true }
  if (fen) {
    const [placement, side = 'w', rights = '-'] = fen.split(' ')
    placement.split('/').forEach((rank, row) => {
      let col = 0
      for (const ch of rank) {
        if (/\d/.test(ch)) {
          col += Number(ch)
          continue
        }
        const c = ch === ch.toUpperCase() ? 'w' : 'b'
        const t = ch.toLowerCase()
        const onHome = row === homeRow(c) && BACK_RANK[col] === t && 'kr'.includes(t)
        const onStart = t === 'p' && row === homeRow(c) + pawnDir(c)
        const id = onHome ? `${c}${t}${col}` : `${c}${t}@${row}${col}`
        board[row][col] = newPiece(id, c, t, { row, col }, t === 'p' ? !onStart : !onHome)
        col++
      }
    })
    turn = side
    castling = { wK: rights.includes('K'), wQ: rights.includes('Q'), bK: rights.includes('k'), bQ: rights.includes('q') }
  } else {
    for (const c of ['w', 'b']) {
      const home = homeRow(c)
      const pawns = home + pawnDir(c)
      for (let col = 0; col < 8; col++) {
        board[home][col] = newPiece(`${c}${BACK_RANK[col]}${col}`, c, BACK_RANK[col], { row: home, col })
        board[pawns][col] = newPiece(`${c}p${col}`, c, 'p', { row: pawns, col })
      }
    }
  }
  const s = {
    board,
    turn,
    castling,
    enPassant: null,
    halfmoveClock: 0,
    mines: [],
    graveyard: { w: [], b: [] },
    effects: { w: { ...NO_EFFECTS }, b: { ...NO_EFFECTS } },
    temp: [],
    hands: { w: [...hands.w], b: [...hands.b] },
    infinite: { w: !!infinite.w, b: !!infinite.b },
    paidDraw: { w: paidDraw.w ?? true, b: paidDraw.b ?? true },
    nextId: 1,
    positionCounts: {},
    turns: [],
    turnInfo: null,
    turnStartSnapshot: null,
    lastTurn: null,
    window: null,
    result: null,
  }
  recordPosition(s, turn)
  startTurn(s)
  return s
}

// A copy that can be changed freely. Pieces, squares and log entries are never mutated in place,
// so nested objects that are only ever replaced can be shared.
function cloneState(s) {
  const ti = s.turnInfo
  return {
    ...s,
    board: s.board.map((row) => [...row]),
    castling: { ...s.castling },
    mines: [...s.mines],
    graveyard: { w: [...s.graveyard.w], b: [...s.graveyard.b] },
    effects: { w: { ...s.effects.w }, b: { ...s.effects.b } },
    temp: [...s.temp],
    hands: { w: [...s.hands.w], b: [...s.hands.b] },
    positionCounts: { ...s.positionCounts },
    turns: [...s.turns],
    turnInfo: ti && {
      ...ti,
      spellsCast: [...ti.spellsCast],
      moves: [...ti.moves],
      ghosts: [...ti.ghosts],
      sitters: { ...ti.sitters },
    },
  }
}

const snapshotOf = (s) => ({ ...cloneState(s), turnStartSnapshot: null, lastTurn: null })

// ---------------------------------------------------------------------------------------------
// Queries

export const pieceOn = (s, sq) => (sq && inBounds(sq.row, sq.col) ? s.board[sq.row][sq.col] : null)
const tempFor = (s, kind, piece) => s.temp.find((e) => e.kind === kind && e.pieceId === piece.id)
export const isFrozen = (s, piece) => !!tempFor(s, 'freeze', piece)
export const armorOf = (s, piece) => tempFor(s, 'armor', piece)
export const isGhost = (s, piece) => !!s.turnInfo?.ghosts.includes(piece.id)
export const mineAt = (s, sq) => s.mines.find((m) => m.row === sq.row && m.col === sq.col)
export const isBlocked = (s, color) => s.temp.some((e) => e.kind === 'block' && e.target === color)

// Whether the side to move may move this piece at all this turn.
function canMove(s, piece) {
  if (piece.c !== s.turn || isFrozen(s, piece)) return false
  if (armorOf(s, piece)?.caster === piece.c) return false // your own armored piece stays put
  return !isGhost(s, piece) // your own ghosted piece stays put (enemy ghosts aren't yours to move)
}

function promotes(s, color, row) {
  const last = homeRow(opponent(color))
  return row === last || (s.effects[color].earlyPromotion && row === last - pawnDir(color))
}

export function findKing(board, color) {
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const p = board[row][col]
      if (p && p.c === color && p.t === 'k') return { row, col }
    }
  }
  return null
}

// Whether `by` attacks the square on `board`, with `by`'s lasting spells. Frozen, armored and
// ghosted pieces still attack; wrapped moves and mines don't count.
export function isAttacked(s, board, row, col, by) {
  const fx = s.effects[by]
  const at = (r, c) => (inBounds(r, c) ? board[r][c] : null)
  const is = (p, t) => p && p.c === by && p.t === t
  const dir = pawnDir(by)
  for (const dc of [-1, 1]) {
    if (is(at(row - dir, col + dc), 'p')) return true
    if (fx.backwardTaking && is(at(row + dir, col + dc), 'p')) return true
  }
  for (const [dr, dc] of KNIGHT) {
    const p = at(row + dr, col + dc)
    if (is(p, 'n') || (fx.queenKnight && is(p, 'q'))) return true
  }
  for (const [dr, dc] of KING) {
    if (is(at(row + dr, col + dc), 'k')) return true
  }
  const slidesHit = (dirs, types) =>
    dirs.some(([dr, dc]) => {
      for (let r = row + dr, c = col + dc; inBounds(r, c); r += dr, c += dc) {
        const p = board[r][c]
        if (p) return p.c === by && types.includes(p.t)
      }
      return false
    })
  return slidesHit(ROOK_DIRS, 'rq') || slidesHit(BISHOP_DIRS, 'bq')
}

export function inCheck(s, board, color) {
  const king = findKing(board, color)
  return !!king && isAttacked(s, board, king.row, king.col, opponent(color))
}

// ---------------------------------------------------------------------------------------------
// Moves

// The piece the side to move would move from `sq`: one left standing on a ghost comes first.
export const movableAt = (s, sq) => s.turnInfo.sitters[key(sq)] ?? pieceOn(s, sq)

// Where the piece on `from` may go, before checking its own king's safety.
// A move is { from, to } plus flags: capture, enPassant, double, castle ('K'|'Q'), promotion,
// backward, wrapped, passedGhost, ontoMine, ontoGhost.
function pseudoMoves(s, from) {
  const ti = s.turnInfo
  const piece = movableAt(s, from)
  if (!piece || !canMove(s, piece)) return []
  const me = piece.c
  const enemy = opponent(me)
  const moves = []
  const kingCaptureOk = ti.kingCaptureAllowed && ti.twoCount === 0

  // What the mover sees on a square: ghosts are see-through.
  const view = (r, c) => {
    const p = s.board[r][c]
    if (!p) return {}
    return isGhost(s, p) ? { ghost: p } : { piece: p }
  }
  // One square further, wrapping round the board if Off the edge allows it.
  const step = (r, c, dr, dc) => {
    let row = r + dr
    let col = c + dc
    if (inBounds(row, col)) return { row, col, wrapped: false }
    if (!ti.offEdge) return null
    row = (row + 8) % 8
    col = (col + 8) % 8
    return { row, col, wrapped: true }
  }
  const add = (to, flags) => {
    if (to.row === from.row && to.col === from.col) return
    moves.push({ from, to: { row: to.row, col: to.col }, ...flags })
  }
  // Flags for finishing on `to`, or null if the piece can't stop there.
  const landing = (to, flags) => {
    const v = view(to.row, to.col)
    if (v.ghost) return v.ghost.c === me ? null : { ...flags, ontoGhost: true }
    if (v.piece) {
      if (v.piece.c === me || armorOf(s, v.piece)) return null
      if (v.piece.t === 'k' && (!kingCaptureOk || flags.wrapped || flags.passedGhost)) return null
      return { ...flags, capture: true }
    }
    if (mineAt(s, to)) return piece.t === 'k' ? null : { ...flags, ontoMine: true }
    return flags
  }

  if (piece.t === 'p') {
    const dir = pawnDir(me)
    const fx = s.effects[me]
    const promo = (to, f) => ({ ...f, promotion: !f.ontoMine && !f.ontoGhost && promotes(s, me, to.row) })
    // A straight step: never a capture. 'pass' means it may go through but not stop.
    const straight = (to) => {
      const v = view(to.row, to.col)
      if (v.piece) return null
      if (v.ghost) return v.ghost.c === me ? 'pass' : { ontoGhost: true }
      return mineAt(s, to) ? { ontoMine: true } : {}
    }
    const one = step(from.row, from.col, dir, 0)
    const f1 = one && straight(one)
    if (f1 && f1 !== 'pass') add(one, promo(one, { ...f1, wrapped: one.wrapped }))
    if (f1 && !piece.moved && from.row === homeRow(me) + dir) {
      const two = step(one.row, one.col, dir, 0)
      const f2 = two && straight(two)
      if (f2 && f2 !== 'pass') {
        add(two, promo(two, { ...f2, double: true, passedGhost: !!view(one.row, one.col).ghost }))
      }
    }
    const captureDirs = [[dir, -1], [dir, 1]]
    if (fx.backwardTaking) captureDirs.push([-dir, -1], [-dir, 1])
    for (const [dr, dc] of captureDirs) {
      const to = step(from.row, from.col, dr, dc)
      if (!to) continue
      const v = view(to.row, to.col)
      if (v.piece && v.piece.c === enemy) {
        const f = landing(to, { wrapped: to.wrapped })
        if (f) add(to, promo(to, f))
      } else if (dr === dir && !v.piece && !v.ghost && !to.wrapped && ti.movesMade === 0) {
        const ep = s.enPassant
        const victim = s.board[from.row][to.col]
        if (ep && ep.color === enemy && sameSquare(ep, to) && victim?.id === ep.pawnId && !armorOf(s, victim)) {
          add(to, { capture: true, enPassant: true, ontoMine: !!mineAt(s, to), promotion: false })
        }
      }
    }
    if (fx.backwardWalking) {
      const back = step(from.row, from.col, -dir, 0)
      const f = back && straight(back)
      if (f && f !== 'pass') add(back, promo(back, { ...f, backward: true, wrapped: back.wrapped }))
    }
    return moves
  }

  const jumps =
    piece.t === 'n' ? KNIGHT : piece.t === 'k' ? KING : piece.t === 'q' && s.effects[me].queenKnight ? KNIGHT : []
  for (const [dr, dc] of jumps) {
    const to = step(from.row, from.col, dr, dc)
    const f = to && landing(to, { wrapped: to.wrapped })
    if (f) add(to, f)
  }

  for (const [dr, dc] of SLIDES[piece.t] ?? []) {
    let r = from.row
    let c = from.col
    let wrapped = false
    let passedGhost = false
    for (let n = 0; n < 7; n++) {
      const to = step(r, c, dr, dc)
      if (!to) break
      r = to.row
      c = to.col
      wrapped ||= to.wrapped
      if (r === from.row && c === from.col) break // once around at most
      const f = landing(to, { wrapped, passedGhost })
      if (f) add(to, f)
      const v = view(r, c)
      if (v.piece) break
      if (v.ghost) passedGhost = true
    }
  }

  if (piece.t === 'k' && piece.id === `${me}k4`) {
    const home = homeRow(me)
    if (from.row === home && from.col === 4 && !inCheck(s, s.board, me)) {
      for (const side of ['K', 'Q']) {
        if (!s.castling[me + side]) continue
        const rookCol = side === 'K' ? 7 : 0
        const rook = s.board[home][rookCol]
        if (!rook || rook.id !== `${me}r${rookCol}` || !canMove(s, rook)) continue
        const path = side === 'K' ? [5, 6] : [1, 2, 3] // every square the king or rook crosses
        if (path.some((col) => s.board[home][col] || mineAt(s, { row: home, col }))) continue
        const kingPath = side === 'K' ? [5, 6] : [3, 2]
        if (kingPath.some((col) => isAttacked(s, s.board, home, col, enemy))) continue
        add({ row: home, col: side === 'K' ? 6 : 2 }, { castle: side })
      }
    }
  }
  return moves
}

// The board right after a move (ignoring end-of-turn ghost destruction), for king-safety checks.
export function boardAfterMove(s, move, promotion = 'q') {
  const b = s.board.map((row) => [...row])
  const sitter = s.turnInfo.sitters[key(move.from)]
  const piece = sitter ?? b[move.from.row][move.from.col]
  if (!sitter) b[move.from.row][move.from.col] = null
  if (move.enPassant) b[move.from.row][move.to.col] = null
  if (move.castle) {
    const [rookFrom, rookTo] = move.castle === 'K' ? [7, 5] : [0, 3]
    b[move.from.row][rookTo] = b[move.from.row][rookFrom]
    b[move.from.row][rookFrom] = null
  }
  if (!move.ontoMine && !move.ontoGhost) {
    b[move.to.row][move.to.col] = move.promotion ? { ...piece, t: promotion } : piece
  }
  return b
}

export function legalMovesFrom(s, from) {
  if (s.result || s.window) return []
  return pseudoMoves(s, from).filter((m) => !inCheck(s, boardAfterMove(s, m), s.turn))
}

function movableSquares(s) {
  const squares = Object.keys(s.turnInfo.sitters).map(fromKey)
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      if (s.board[row][col]?.c === s.turn) squares.push({ row, col })
    }
  }
  return squares
}

export function allLegalMoves(s) {
  return movableSquares(s).flatMap((sq) => legalMovesFrom(s, sq))
}

export function hasAnyLegalMove(s) {
  if (s.result) return false
  return movableSquares(s).some((sq) => pseudoMoves(s, sq).some((m) => !inCheck(s, boardAfterMove(s, m), s.turn)))
}

// ---------------------------------------------------------------------------------------------
// Turn structure

// Moves still to make this turn (Two in a row raises it; board-changing spells then use moves up).
export function movesRemaining(s) {
  const ti = s.turnInfo
  const allowed = ti.twoCount > 0 ? 1 + ti.twoCount - ti.boardChanges : 1
  const left = allowed - ti.movesMade
  // Spells that use up every move still leave one to get out of check.
  if (left <= 0 && ti.movesMade === 0 && inCheck(s, s.board, s.turn)) return 1
  return left
}

export function canEndTurn(s) {
  if (s.result || s.window) return false
  const ti = s.turnInfo
  const enemyKing = findKing(s.board, opponent(s.turn))
  if (enemyKing && inCheck(s, s.board, s.turn)) return false
  if (movesRemaining(s) <= 0) return true
  if (ti.twoCount > 0) return ti.movesMade > 0 && !hasAnyLegalMove(s)
  return ti.movesMade === 0 && ti.boardChanges > 0 && !ti.requireMove
}

function startTurn(s) {
  const me = s.turn
  s.temp = s.temp.filter((e) => !(e.kind === 'armor' && e.caster === me))
  const enemyKing = findKing(s.board, opponent(me))
  s.turnInfo = {
    spellsCast: [],
    twoCount: 0,
    boardChanges: 0,
    requireMove: false,
    movesMade: 0,
    moves: [],
    ghosts: [],
    sitters: {},
    offEdge: false,
    // "If your opponent's king is in check when your turn starts, you may capture it."
    kingCaptureAllowed: !!enemyKing && isAttacked(s, s.board, enemyKing.row, enemyKing.col, me),
  }
  s.window = null
  s.turnStartSnapshot = snapshotOf(s)
  evaluateTurnStart(s)
}

function evaluateTurnStart(s) {
  const me = s.turn
  const myKing = findKing(s.board, me)
  if (!myKing) return openWindow(s, findKing(s.board, opponent(me)) ? 'kingLost' : 'bothKings')
  if (!hasAnyLegalMove(s)) {
    if (inCheck(s, s.board, me)) return finish(s, { winner: opponent(me), reason: 'checkmate' })
    return openWindow(s, 'stalemate')
  }
  if (insufficientMaterial(s.board)) return finish(s, { winner: null, reason: 'insufficient material' })
  if ((s.positionCounts[positionKey(s, me)] ?? 0) >= 3) {
    return finish(s, { winner: null, reason: 'threefold repetition' })
  }
  if (s.halfmoveClock >= 100) return finish(s, { winner: null, reason: 'the fifty-move rule' })
}

const finish = (s, result) => {
  s.result = result
  s.window = null
}

export function windowResult(s) {
  const { kind, player } = s.window
  if (kind === 'kingLost') return { winner: opponent(player), reason: 'king lost' }
  if (kind === 'bothKings') return { winner: null, reason: 'both kings destroyed' }
  return { winner: null, reason: 'stalemate' }
}

// The window only opens if some spell could still undo the result.
function openWindow(s, kind) {
  s.window = { kind, player: s.turn }
  if (!SPELL_IDS_IN_HAND(s).some((id) => castOptions(s, id, 1).length > 0)) finish(s, windowResult(s))
}
const SPELL_IDS_IN_HAND = (s) => [...new Set(s.hands[s.turn])]

export function acceptResult(state) {
  if (!state.window) fail('There is nothing to accept.')
  const s = cloneState(state)
  finish(s, windowResult(s))
  return s
}

export function endTurn(state) {
  if (!canEndTurn(state)) fail("You can't end your turn yet.")
  const s = cloneState(state)
  endTurnInternal(s)
  return s
}

function endTurnInternal(s) {
  const me = s.turn
  const ti = s.turnInfo
  // Pieces left on a ghost are destroyed as it turns solid.
  for (const [k, piece] of Object.entries(ti.sitters)) {
    destroy(s, piece, fromKey(k))
    s.halfmoveClock = 0
  }
  ti.sitters = {}
  ti.ghosts = []
  if (ti.movesMade === 0) recordPosition(s, opponent(me))
  s.temp = s.temp.filter((e) => !(e.kind === 'freeze' && e.owner === me) && !(e.kind === 'block' && e.target === me))
  // A double step of mine stays capturable en passant if the pawn and the skipped square are unchanged.
  const ep = s.enPassant
  if (ep && ep.color === me) {
    const pawn = s.board[ep.row + pawnDir(me)]?.[ep.col]
    if (pawn?.id !== ep.pawnId || s.board[ep.row][ep.col]) s.enPassant = null
  } else {
    s.enPassant = null
  }
  s.turns.push({ color: me, moves: ti.moves, spells: ti.spellsCast })

  const myKing = findKing(s.board, me)
  const enemyKing = findKing(s.board, opponent(me))
  if (!myKing && enemyKing) return finish(s, { winner: opponent(me), reason: 'own king destroyed' })
  if (enemyKing && myKing && inCheck(s, s.board, me)) fail('You can never end your turn in check.')

  s.lastTurn = { color: me, snapshot: s.turnStartSnapshot, spellsCast: ti.spellsCast }
  s.turn = opponent(me)
  startTurn(s)
}

// ---------------------------------------------------------------------------------------------
// Playing a move

export function playMove(state, from, to, promotion = 'q', { notation = true } = {}) {
  const move = legalMovesFrom(state, from).find((m) => sameSquare(m.to, to))
  if (!move) fail('That move is not allowed.')
  if (move.promotion && !PROMOTION_TYPES.includes(promotion)) fail('Choose a piece to promote to.', 'promotion')
  const san = notation ? moveSan(state, move, promotion) : ''
  const s = cloneState(state)
  const me = s.turn
  const ti = s.turnInfo
  const k = key(from)
  let piece = ti.sitters[k]
  if (piece) {
    delete ti.sitters[k]
  } else {
    piece = s.board[from.row][from.col]
    s.board[from.row][from.col] = null
  }
  piece = { ...piece, moved: true }
  let reset = false

  if (move.enPassant) {
    destroy(s, s.board[from.row][to.col], { row: from.row, col: to.col })
    s.board[from.row][to.col] = null
    reset = true
  } else if (move.capture) {
    destroy(s, s.board[to.row][to.col], to)
    s.board[to.row][to.col] = null
    reset = true
  }
  if (move.castle) {
    const [rookFrom, rookTo] = move.castle === 'K' ? [7, 5] : [0, 3]
    s.board[from.row][rookTo] = { ...s.board[from.row][rookFrom], moved: true }
    s.board[from.row][rookFrom] = null
  }
  if (move.backward) piece.back = true
  if (piece.t === 'p' && !piece.back) reset = true
  touchCastling(s, piece)

  if (move.ontoMine) {
    removeMine(s, to)
    destroy(s, piece, to)
    reset = true
  } else if (move.ontoGhost) {
    ti.sitters[key(to)] = piece
  } else {
    if (move.promotion) {
      piece.t = promotion
      reset = true
    }
    s.board[to.row][to.col] = piece
  }
  s.halfmoveClock = reset ? 0 : s.halfmoveClock + 1
  if (move.double) s.enPassant = { row: (from.row + to.row) / 2, col: from.col, pawnId: piece.id, color: me }
  else if (s.enPassant?.color !== me) s.enPassant = null

  ti.movesMade++
  ti.offEdge = false
  const enemyKing = findKing(s.board, opponent(me))
  ti.moves.push(san + (notation && enemyKing && inCheck(s, s.board, opponent(me)) ? '+' : ''))
  recordPosition(s, opponent(me))

  if (!enemyKing || movesRemaining(s) <= 0 || (ti.twoCount > 0 && !hasAnyLegalMove(s))) endTurnInternal(s)
  if (notation && s.result?.reason === 'checkmate') {
    const turn = s.turns.at(-1)
    turn.moves = turn.moves.map((m, i) => (i === turn.moves.length - 1 ? m.replace(/\+?$/, '#') : m))
  }
  return s
}

// ---------------------------------------------------------------------------------------------
// Casting spells

export function castSpell(state, spellId, params = {}) {
  if (state.result) fail('The game is over.')
  const me = state.turn
  const ti = state.turnInfo
  if (!SPELLS[spellId]) fail('Unknown spell.')
  const index = state.hands[me].indexOf(spellId)
  if (index < 0) fail("You don't hold that card.")
  if (ti.movesMade > 0) fail('Spells are cast before your move.')
  if (state.window && state.window.kind !== 'stalemate' && spellId !== 'turnBack' && spellId !== 'resurrection') {
    fail('Only a spell that undoes the result can be cast now.')
  }
  if (isBlocked(state, me) && spellId !== 'turnBack' && spellId !== 'resurrection') {
    fail('Your spells are blocked this turn.')
  }

  const s = cloneState(state)
  if (!s.infinite?.[me]) s.hands[me].splice(index, 1)
  s.turnInfo.spellsCast.push(spellId)
  const outcome = EFFECTS[spellId](s, params) ?? {}

  if (outcome.endsGame) return s
  if (outcome.endsTurn) {
    endTurnInternal(s)
    return s
  }
  if (s.window) {
    const myKing = findKing(s.board, me)
    if (s.window.kind === 'bothKings' && myKing) {
      finish(s, { winner: me, reason: 'king resurrected' })
      return s
    }
    if (s.window.kind === 'kingLost' && !myKing) fail('That would not bring back your king.')
    s.window = null
  }
  if (!canEndTurn(s) && !hasAnyLegalMove(s)) fail('That would leave you without a legal move.')
  // Board-changing spells can use up every move of Two in a row.
  if (s.turnInfo.twoCount > 0 && movesRemaining(s) <= 0 && canEndTurn(s)) endTurnInternal(s)
  return s
}

function requirePromotion(promotion) {
  if (!promotion) fail('Choose a piece to promote to.', 'promotion')
  if (!PROMOTION_TYPES.includes(promotion)) fail('Not a piece a pawn can promote to.')
}

// Promotes `piece` (a copy, changed in place) if it is a pawn arriving on its promotion rank.
function promoteOnArrival(s, piece, row, promotion) {
  if (piece.t !== 'p' || !promotes(s, piece.c, row)) return
  requirePromotion(promotion)
  piece.t = promotion
}

function destroy(s, piece, sq) {
  s.graveyard[piece.c].push({ piece: { ...piece }, lastSquare: { row: sq.row, col: sq.col } })
  s.temp = s.temp.filter((e) => e.pieceId !== piece.id)
  if (s.turnInfo) s.turnInfo.ghosts = s.turnInfo.ghosts.filter((id) => id !== piece.id)
  touchCastling(s, piece)
}

// A king or rook that moves, changes or leaves the board loses its castling rights for good.
function touchCastling(s, piece) {
  const c = piece.c
  if (piece.id === `${c}k4`) s.castling[c + 'K'] = s.castling[c + 'Q'] = false
  if (piece.id === `${c}r7`) s.castling[c + 'K'] = false
  if (piece.id === `${c}r0`) s.castling[c + 'Q'] = false
}

const removeMine = (s, sq) => {
  s.mines = s.mines.filter((m) => !(m.row === sq.row && m.col === sq.col))
}

function targetPiece(s, sq, message) {
  const p = pieceOn(s, sq)
  if (!p) fail(message)
  if (armorOf(s, p)) fail("Armor protects that piece from spells.")
  return p
}

function setLasting(s, effect) {
  if (s.effects[s.turn][effect]) fail('That spell is already active for you.')
  s.effects[s.turn][effect] = true
  s.turnInfo.requireMove = true
}

// Where a lost piece would come back, or null if it can't.
export function resurrectionSquare(s, { piece, lastSquare }) {
  const changed = piece.t !== piece.originalType // promoted or shapeshifted
  const order = changed ? [piece.origin, lastSquare] : [lastSquare, piece.origin]
  for (const sq of order) {
    if (!sq || s.board[sq.row][sq.col] || mineAt(s, sq)) continue
    if (piece.t === 'k') {
      const b = s.board.map((row) => [...row])
      b[sq.row][sq.col] = piece
      if (isAttacked(s, b, sq.row, sq.col, opponent(piece.c))) continue
    }
    return sq
  }
  return null
}

// The square next to `from` that `to` names, wrapping only if Off the edge allows it.
function neighbor(s, from, to) {
  for (const [dr, dc] of KING) {
    let row = from.row + dr
    let col = from.col + dc
    let wrapped = false
    if (!inBounds(row, col)) {
      if (!s.turnInfo.offEdge) continue
      row = (row + 8) % 8
      col = (col + 8) % 8
      wrapped = true
    }
    if (row === to?.row && col === to?.col) return { row, col, wrapped }
  }
  return null
}

// The squares between two pieces on one straight line (rank, file or diagonal), if all are empty
// and free of mines. With Off the edge the line may wrap round the board. A direct line is
// preferred to a wrapped one.
function castlingPath(s, from, to) {
  let best = null
  for (const [dr, dc] of KING) {
    const between = []
    let row = from.row
    let col = from.col
    let wrapped = false
    for (let n = 0; n < 7; n++) {
      row += dr
      col += dc
      if (!inBounds(row, col)) {
        if (!s.turnInfo.offEdge) break
        row = (row + 8) % 8
        col = (col + 8) % 8
        wrapped = true
      }
      if (row === from.row && col === from.col) break
      if (row === to.row && col === to.col) {
        if (!best || (best.wrapped && !wrapped)) best = { between, wrapped }
        break
      }
      if (s.board[row][col] || mineAt(s, { row, col })) break
      between.push({ row, col })
    }
  }
  return best
}

const EFFECTS = {
  teleport(s, { from, to, promotion }) {
    const me = s.turn
    const piece = pieceOn(s, from)
    if (!piece || piece.c !== me) fail('Choose one of your pieces.')
    if (!canMove(s, piece)) fail("That piece can't move this turn.")
    if (!to || !inBounds(to.row, to.col) || sameSquare(from, to)) fail('Choose a different square.')
    const target = s.board[to.row][to.col]
    if (target && armorOf(s, target)) fail("An armored piece can't be a Teleport target.")
    if (target && isGhost(s, target) && target.c === me) fail('No piece may stop on your own ghost.')
    if (!target && mineAt(s, to) && piece.t === 'k') fail("A king can't land on a mine.")
    s.board[from.row][from.col] = null
    const moved = { ...piece, moved: true }
    touchCastling(s, piece)
    let reset = piece.t === 'p'
    s.enPassant = null
    if (target && isGhost(s, target)) {
      destroy(s, moved, to) // the ghost turns solid; your piece is lost
      reset = true
    } else if (target) {
      s.board[to.row][to.col] = null
      destroy(s, target, to)
      destroy(s, moved, to)
      reset = true
    } else if (mineAt(s, to)) {
      removeMine(s, to)
      destroy(s, moved, to)
      reset = true
    } else {
      promoteOnArrival(s, moved, to.row, promotion)
      s.board[to.row][to.col] = moved
    }
    s.halfmoveClock = reset ? 0 : s.halfmoveClock + 1
    const myKing = findKing(s.board, me)
    const enemyKing = findKing(s.board, opponent(me))
    if (myKing && enemyKing && inCheck(s, s.board, me)) fail('That would leave your king in check.')
    return { endsTurn: true }
  },

  resurrection(s, { pieceId, promotion }) {
    const me = s.turn
    const i = s.graveyard[me].findIndex((e) => e.piece.id === pieceId)
    if (i < 0) fail('Choose one of your lost pieces.')
    const entry = s.graveyard[me][i]
    const kingOnly = isBlocked(s, me) || (s.window && s.window.kind !== 'stalemate')
    if (kingOnly && entry.piece.t !== 'k') fail('Only your king can be resurrected now.')
    const sq = resurrectionSquare(s, entry)
    if (!sq) fail('There is no free square for that piece to return to.')
    s.graveyard[me].splice(i, 1)
    const piece = { ...entry.piece, moved: true }
    promoteOnArrival(s, piece, sq.row, promotion)
    s.board[sq.row][sq.col] = piece
    s.halfmoveClock = 0
    s.turnInfo.boardChanges++
  },

  backwardTaking: (s) => setLasting(s, 'backwardTaking'),
  queenKnight: (s) => setLasting(s, 'queenKnight'),
  backwardWalking: (s) => setLasting(s, 'backwardWalking'),

  freeze(s, { target }) {
    const p = targetPiece(s, target, 'Choose an enemy piece.')
    if (p.c === s.turn) fail('Choose an enemy piece.')
    if (isFrozen(s, p)) fail('That piece is already frozen.')
    s.temp.push({ kind: 'freeze', pieceId: p.id, owner: p.c })
    s.turnInfo.requireMove = true
  },

  skipper(s) {
    if (inCheck(s, s.board, s.turn)) fail("You can't skip while you're in check.")
    s.enPassant = null
    s.halfmoveClock++
    return { endsTurn: true }
  },

  earlyPromotion(s, { promotion }) {
    const me = s.turn
    setLasting(s, 'earlyPromotion')
    const row = homeRow(opponent(me)) - pawnDir(me)
    let promoted = false
    for (let col = 0; col < 8; col++) {
      const p = s.board[row][col]
      if (p?.c === me && p.t === 'p') {
        requirePromotion(promotion)
        s.board[row][col] = { ...p, t: promotion }
        promoted = true
      }
    }
    if (promoted) {
      s.halfmoveClock = 0
      s.turnInfo.boardChanges++
      s.turnInfo.requireMove = false
    }
  },

  turnBack(s) {
    const me = s.turn
    const opp = opponent(me)
    if (s.turnInfo.spellsCast.length !== 1) fail('Turn Back Time must be the first spell of your turn.')
    const last = s.lastTurn
    if (!last?.snapshot || last.color !== opp) fail('Your opponent has no turn to reverse yet.')
    const restored = cloneState(last.snapshot)
    // Their cards come back, except Turn Back Time itself (cards that are never used up stay).
    const theirs = [...restored.hands[opp]]
    for (const id of last.spellsCast) {
      if (id === 'turnBack' && theirs.includes('turnBack') && !s.infinite?.[opp]) {
        theirs.splice(theirs.indexOf('turnBack'), 1)
      }
    }
    const mine = [...restored.hands[me]]
    if (mine.includes('turnBack') && !s.infinite?.[me]) mine.splice(mine.indexOf('turnBack'), 1)
    const turnInfo = { ...s.turnInfo, requireMove: true, kingCaptureAllowed: false, ghosts: [], sitters: {} }
    Object.assign(s, restored, {
      turn: me,
      hands: { [me]: mine, [opp]: theirs },
      turnInfo,
      turnStartSnapshot: s.turnStartSnapshot,
      lastTurn: null,
      window: null,
      result: null,
      nextId: Math.max(s.nextId, restored.nextId),
    })
  },

  twoInARow(s) {
    s.turnInfo.twoCount++
  },

  mindControl(s, { target, to, promotion }) {
    const me = s.turn
    if (inCheck(s, s.board, me)) fail("Mind control can't be cast while you're in check.")
    const p = targetPiece(s, target, 'Choose an enemy piece.')
    if (p.c === me) fail('Choose an enemy piece.')
    const dest = neighbor(s, target, to)
    if (!dest) fail('Choose a neighboring square.')
    const occupant = s.board[dest.row][dest.col]
    if (occupant?.c === p.c) fail("It can't land on its own side's piece.")
    if (occupant && armorOf(s, occupant)) fail("It can't be pushed onto an armored piece.")
    if (occupant?.t === 'k') fail("It can't be pushed onto your king.")
    const moved = { ...p, moved: true }
    if (p.t === 'k') {
      if (mineAt(s, dest)) fail("A king can't be pushed onto a mine.")
      const b = s.board.map((row) => [...row])
      b[target.row][target.col] = null
      b[dest.row][dest.col] = moved
      if (isAttacked(s, b, dest.row, dest.col, me)) fail("Their king can't be pushed into check.")
    }
    s.board[target.row][target.col] = null
    touchCastling(s, p)
    let reset = p.t === 'p'
    if (occupant) {
      s.board[dest.row][dest.col] = null
      destroy(s, occupant, dest)
      reset = true
    }
    if (!occupant && mineAt(s, dest)) {
      removeMine(s, dest)
      destroy(s, moved, dest)
      reset = true
    } else {
      promoteOnArrival(s, moved, dest.row, promotion)
      s.board[dest.row][dest.col] = moved
    }
    if (reset) s.halfmoveClock = 0
    if (dest.wrapped) s.turnInfo.offEdge = false
    s.turnInfo.requireMove = true
  },

  offEdge(s) {
    if (s.turnInfo.offEdge) fail('Off the edge is already active this turn.')
    s.turnInfo.offEdge = true
    s.turnInfo.requireMove = true
  },

  ghost(s, { target }) {
    const p = targetPiece(s, target, 'Choose a piece.')
    if (isGhost(s, p)) fail('That piece is already a ghost.')
    s.turnInfo.ghosts.push(p.id)
    s.turnInfo.requireMove = true
  },

  sniper(s, { target }) {
    const p = pieceOn(s, target)
    if (p) {
      if (p.c === s.turn || p.t !== 'p') fail('Choose an enemy pawn or a mine.')
      if (armorOf(s, p)) fail('Armor protects that piece from spells.')
      s.board[target.row][target.col] = null
      destroy(s, p, target)
      s.halfmoveClock = 0
    } else if (target && mineAt(s, target)) {
      removeMine(s, target)
    } else {
      fail('Choose an enemy pawn or a mine.')
    }
    s.turnInfo.boardChanges++
  },

  landmine(s, { target }) {
    if (!target || !inBounds(target.row, target.col) || s.board[target.row][target.col]) {
      fail('Choose an empty square.')
    }
    if (mineAt(s, target)) removeMine(s, target) // mine on mine: both go
    else s.mines.push({ row: target.row, col: target.col, owner: s.turn })
    s.turnInfo.requireMove = true
  },

  block(s) {
    const opp = opponent(s.turn)
    if (isBlocked(s, opp)) fail("Your opponent's spells are already blocked.")
    s.temp.push({ kind: 'block', target: opp })
    s.turnInfo.requireMove = true
  },

  shapeshift(s, { target, into, promotion }) {
    const p = targetPiece(s, target, 'Choose one of your pieces.')
    if (p.c !== s.turn || p.t === 'k') fail('Choose one of your pieces other than the king.')
    if (!['p', 'b', 'n', 'r'].includes(into) || into === p.t) fail('Choose a different kind of piece.')
    const changed = { ...p, t: into }
    if (into === 'p') changed.moved = true
    touchCastling(s, p)
    promoteOnArrival(s, changed, target.row, promotion)
    s.board[target.row][target.col] = changed
    s.halfmoveClock = 0
    s.turnInfo.boardChanges++
  },

  armor(s, { target }) {
    const p = targetPiece(s, target, 'Choose a piece.')
    s.temp.push({ kind: 'armor', pieceId: p.id, caster: s.turn })
    s.turnInfo.requireMove = true
  },

  magicCastling(s, { from, to, promotion }) {
    const me = s.turn
    const ti = s.turnInfo
    if (inCheck(s, s.board, me)) fail("Magic Castling can't be cast while you're in check.")
    const a = pieceOn(s, from)
    const b = pieceOn(s, to)
    if (!a || !b || a.c !== me || b.c !== me || sameSquare(from, to)) fail('Choose two of your pieces.')
    // A piece you can't move (frozen, armored by you, your own ghost) can't swap. Armor your
    // opponent put on your piece doesn't stop it.
    if (!canMove(s, a) || !canMove(s, b)) fail("One of those pieces can't move this turn.")
    const path = castlingPath(s, from, to)
    if (!path) fail('The two pieces need a clear straight line between them, with no pieces or mines.')
    const board = s.board.map((row) => [...row])
    board[from.row][from.col] = b
    board[to.row][to.col] = a
    const king = a.t === 'k' ? to : b.t === 'k' ? from : null
    if (king) {
      const crossed = [...path.between, king]
      if (crossed.some((sq) => isAttacked(s, board, sq.row, sq.col, opponent(me)))) {
        fail("A king can't pass through or land on an attacked square.")
      }
    }
    if (inCheck(s, board, me)) fail('That would leave your king in check.')
    const movedA = { ...a, moved: true }
    const movedB = { ...b, moved: true }
    touchCastling(s, a)
    touchCastling(s, b)
    promoteOnArrival(s, movedA, to.row, promotion)
    promoteOnArrival(s, movedB, from.row, promotion)
    s.board[to.row][to.col] = movedA
    s.board[from.row][from.col] = movedB
    s.halfmoveClock = a.t === 'p' || b.t === 'p' ? 0 : s.halfmoveClock + 1
    if (path.wrapped) ti.offEdge = false
    // It counts as a move: it ends the turn, except that Two in a row still leaves the next move.
    if (ti.twoCount > 0) {
      ti.boardChanges++
      return
    }
    return { endsTurn: true }
  },

  payToDraw(s) {
    const me = s.turn
    const allowed = s.paidDraw?.[me] ?? true
    if (allowed !== true) fail(allowed || "Pay to Draw can't be used in this game.")
    // It can't undo a result that is already on the board.
    if (s.window || !findKing(s.board, me)) fail("Pay to Draw can't save a game that's already decided.")
    if (inCheck(s, s.board, me)) fail("Pay to Draw can't be cast while you're in check.")
    finish(s, { winner: null, reason: 'paid draw', by: me })
    return { endsGame: true }
  },

  helloPawn(s, { target, promotion }) {
    const me = s.turn
    if (!target || !inBounds(target.row, target.col) || s.board[target.row][target.col]) {
      fail('Choose an empty square.')
    }
    const pawn = newPiece(`${me}x${s.nextId++}`, me, 'p', { row: target.row, col: target.col }, true)
    s.halfmoveClock = 0
    s.turnInfo.boardChanges++
    if (mineAt(s, target)) {
      removeMine(s, target)
      s.graveyard[me].push({ piece: pawn, lastSquare: { row: target.row, col: target.col } })
      return
    }
    promoteOnArrival(s, pawn, target.row, promotion)
    s.board[target.row][target.col] = pawn
  },
}

// ---------------------------------------------------------------------------------------------
// Choosing spell targets

const ALL_SQUARES = Array.from({ length: 64 }, (_, i) => ({ row: Math.floor(i / 8), col: i % 8 }))

// Everything that could fill one step of a spell, before checking the full rules.
export function stepCandidates(s, kind, params) {
  const me = s.turn
  switch (kind) {
    case 'ownPiece':
      return ALL_SQUARES.filter((sq) => pieceOn(s, sq)?.c === me)
    case 'enemyPiece':
      return ALL_SQUARES.filter((sq) => pieceOn(s, sq)?.c === opponent(me))
    case 'anyPiece':
      return ALL_SQUARES.filter((sq) => pieceOn(s, sq))
    case 'emptySquare':
      return ALL_SQUARES.filter((sq) => !pieceOn(s, sq))
    case 'square':
      return ALL_SQUARES
    case 'snipeTarget':
      return ALL_SQUARES.filter((sq) => {
        const p = pieceOn(s, sq)
        return p ? p.c !== me && p.t === 'p' : !!mineAt(s, sq)
      })
    case 'adjacent': {
      const from = params.target
      return KING.map(([dr, dc]) => {
        const row = from.row + dr
        const col = from.col + dc
        if (inBounds(row, col)) return { row, col }
        return s.turnInfo.offEdge ? { row: (row + 8) % 8, col: (col + 8) % 8 } : null
      }).filter(Boolean)
    }
    case 'grave':
      return s.graveyard[me].map((e) => e.piece.id)
    case 'shapeType':
      return ['p', 'b', 'n', 'r']
    default:
      return []
  }
}

// Whether casting with these (complete) parameters would be allowed. A missing promotion choice
// doesn't count against it.
export function canCastWith(s, spellId, params) {
  try {
    castSpell(s, spellId, { promotion: 'q', ...params })
    return true
  } catch (err) {
    if (err instanceof RuleError) return false
    throw err
  }
}

// The valid choices for the next step of casting `spellId` with the steps chosen so far. Earlier
// steps of two-step spells are only roughly checked; the last step is fully checked.
export function spellStepOptions(s, spellId, params = {}) {
  const steps = SPELLS[spellId].steps
  const index = steps.findIndex((st) => params[st.param] === undefined)
  if (index < 0) return null
  const step = steps[index]
  const isLast = index === steps.length - 1
  const options = stepCandidates(s, step.kind, params).filter((value) => {
    const next = { ...params, [step.param]: value }
    return isLast ? canCastWith(s, spellId, next) : castOptions(s, spellId, 1, next).length > 0
  })
  return { step, options }
}

// Up to `limit` complete, valid parameter sets for a spell (extending `params`).
export function castOptions(s, spellId, limit = Infinity, params = {}) {
  if (!s.hands[s.turn].includes(spellId)) return []
  const steps = SPELLS[spellId].steps
  const found = []
  const search = (i, chosen) => {
    if (found.length >= limit) return
    if (i === steps.length) {
      if (canCastWith(s, spellId, chosen)) found.push(chosen)
      return
    }
    const step = steps[i]
    if (chosen[step.param] !== undefined) return search(i + 1, chosen)
    for (const value of stepCandidates(s, step.kind, chosen)) {
      search(i + 1, { ...chosen, [step.param]: value })
      if (found.length >= limit) return
    }
  }
  search(0, params)
  return found
}

export const isCastable = (s, spellId) => castOptions(s, spellId, 1).length > 0

// ---------------------------------------------------------------------------------------------
// Draw rules and notation

function positionKey(s, side) {
  const cells = s.board.map((row) => row.map((p) => (p ? p.c + p.t : '..')).join('')).join('/')
  const rights = ['wK', 'wQ', 'bK', 'bQ'].filter((k) => s.castling[k]).join('')
  let ep = '-'
  const e = s.enPassant
  if (e && e.color !== side) {
    const pawnRow = e.row - pawnDir(side)
    const capturable = [-1, 1].some((dc) => {
      const p = inBounds(pawnRow, e.col + dc) && s.board[pawnRow][e.col + dc]
      return p && p.c === side && p.t === 'p'
    })
    if (capturable) ep = key(e)
  }
  return `${cells} ${side} ${rights || '-'} ${ep}`
}

function recordPosition(s, side) {
  const k = positionKey(s, side)
  s.positionCounts[k] = (s.positionCounts[k] ?? 0) + 1
}

// Whether `color` has too little to ever checkmate: a bare king, or king and one knight or bishop.
// (Used when the other side runs out of time: then the game is a draw, not a loss.)
export function cannotMate(board, color) {
  const pieces = board.flat().filter((p) => p && p.c === color && p.t !== 'k')
  return pieces.length === 0 || (pieces.length === 1 && 'nb'.includes(pieces[0].t))
}

function insufficientMaterial(board) {
  const minors = []
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const p = board[row][col]
      if (!p || p.t === 'k') continue
      if ('pqr'.includes(p.t)) return false
      minors.push({ t: p.t, shade: (row + col) % 2 })
    }
  }
  if (minors.length <= 1) return true
  return minors.every((m) => m.t === 'b' && m.shade === minors[0].shade)
}

// Standard algebraic notation (without the check mark, which playMove adds).
function moveSan(s, move, promotion) {
  if (move.castle) return move.castle === 'K' ? 'O-O' : 'O-O-O'
  const piece = movableAt(s, move.from)
  const dest = squareName(move.to)
  if (piece.t === 'p') {
    const capture = move.capture ? FILES[move.from.col] + 'x' : ''
    return capture + dest + (move.promotion ? '=' + promotion.toUpperCase() : '')
  }
  const rivals = movableSquares(s).filter((sq) => {
    if (sameSquare(sq, move.from)) return false
    const other = movableAt(s, sq)
    return other.t === piece.t && legalMovesFrom(s, sq).some((m) => sameSquare(m.to, move.to))
  })
  let which = ''
  if (rivals.length) {
    if (!rivals.some((sq) => sq.col === move.from.col)) which = FILES[move.from.col]
    else if (!rivals.some((sq) => sq.row === move.from.row)) which = String(8 - move.from.row)
    else which = squareName(move.from)
  }
  return PIECE_LETTERS[piece.t] + which + (move.capture ? 'x' : '') + dest
}

// The position in Forsyth–Edwards Notation, for the chess engine.
export function toFen(s) {
  const ranks = s.board.map((cells) => {
    let text = ''
    let empty = 0
    for (const p of cells) {
      if (!p) {
        empty++
        continue
      }
      if (empty) text += empty
      empty = 0
      text += p.c === 'w' ? p.t.toUpperCase() : p.t
    }
    return empty ? text + empty : text
  })
  const rights =
    ['wK', 'wQ', 'bK', 'bQ']
      .filter((k) => s.castling[k])
      .map((k) => (k[0] === 'w' ? k[1] : k[1].toLowerCase()))
      .join('') || '-'
  const e = s.enPassant
  const ep = e && e.color !== s.turn && s.turnInfo.movesMade === 0 ? squareName(e) : '-'
  const fullmove = Math.floor(s.turns.length / 2) + 1
  return `${ranks.join('/')} ${s.turn} ${rights} ${ep} ${Math.min(s.halfmoveClock, 99)} ${fullmove}`
}

// Whether a standard chess engine can read this position: one king each, no pawns on the end
// ranks, ordinary piece counts, and the side not to move not in check.
export function isStandardPosition(s) {
  for (const c of ['w', 'b']) {
    let kings = 0
    let pawns = 0
    let pieces = 0
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const p = s.board[row][col]
        if (!p || p.c !== c) continue
        pieces++
        if (p.t === 'k') kings++
        if (p.t === 'p') {
          pawns++
          if (row === 0 || row === 7) return false
        }
      }
    }
    if (kings !== 1 || pawns > 8 || pieces > 16) return false
  }
  return !inCheck(s, s.board, opponent(s.turn))
}

export const uciOf = (move, promotion = 'q') =>
  squareName(move.from) + squareName(move.to) + (move.promotion ? promotion : '')
