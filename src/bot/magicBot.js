// Decides a bot's next action in Magic Chess: cast a spell, move, end the turn, or (when a
// game-ending result can be undone) cast a rescue spell or accept.
//
// Spells are judged by trying them with the rules engine and scoring the result: material, plus
// what the bot could win with its next move, minus what the opponent could win back. Moves come
// from Stockfish (limited to moves Magic Chess allows) whenever the position is one it can read;
// otherwise the bot picks the move that wins the most material.

import * as M from '../magic/engine.js'
import { SPELLS } from '../magic/spells.js'

const pick = (list) => list[Math.floor(Math.random() * list.length)]
const jitter = (amount) => (Math.random() * 2 - 1) * amount
const yieldToBrowser = () => new Promise((resolve) => setTimeout(resolve, 0))

// Spells whose value doesn't show up in the next move or two; cast now and then.
const SETUP_SPELLS = ['queenKnight', 'backwardTaking', 'backwardWalking', 'earlyPromotion', 'block', 'landmine']

function pieceValue(s, piece) {
  const value = M.VALUES[piece.t]
  return piece.t === 'q' && s.effects[piece.c].queenKnight ? value + 2 : value
}

// Material from `me`'s side, in pawns. A missing king counts as a lost game.
function material(s, me) {
  let score = 0
  for (const row of s.board) {
    for (const p of row) if (p) score += (p.c === me ? 1 : -1) * pieceValue(s, p)
  }
  if (!M.findKing(s.board, me)) score -= 100
  if (!M.findKing(s.board, M.opponent(me))) score += 100
  return score
}

export function evaluate(s, me) {
  if (s.result) return s.result.winner === me ? 1000 : s.result.winner ? -1000 : 0
  if (s.window) {
    const theirs = s.window.player !== me
    if (s.window.kind === 'kingLost') return theirs ? 200 : -200
    if (s.window.kind === 'bothKings') return theirs ? -50 : 50
    return 0
  }
  return material(s, me)
}

// Roughly what a move wins for the side to move: the capture, a promotion, minus the piece if it
// is left hanging (or lost to a mine or ghost).
function moveGain(s, move) {
  const me = s.turn
  const mover = M.movableAt(s, move.from)
  let gain = 0
  if (move.capture) {
    const victim = move.enPassant ? s.board[move.from.row][move.to.col] : s.board[move.to.row][move.to.col]
    gain += victim.t === 'k' ? 500 : pieceValue(s, victim)
  }
  if (move.ontoMine || move.ontoGhost) return gain - (mover.t === 'k' ? 500 : pieceValue(s, mover))
  if (move.promotion) gain += 8
  const board = M.boardAfterMove(s, move)
  const landed = board[move.to.row][move.to.col]
  if (landed && M.isAttacked(s, board, move.to.row, move.to.col, M.opponent(me))) {
    const value = pieceValue(s, landed)
    const defended = M.isAttacked(s, board, move.to.row, move.to.col, me)
    gain -= defended ? Math.max(0, value - 3) * 0.8 : value
  }
  if (M.inCheck(s, board, M.opponent(me))) gain += 0.3
  return gain
}

// The best the side to move (`me`) can still do this turn: its top move, plus a second with Two in a row.
function followUp(s, me) {
  if (s.result || s.window || s.turn !== me) return 0
  const moves = M.allLegalMoves(s)
  if (!moves.length) return M.canEndTurn(s) ? 0 : -2
  const gains = moves.map((m) => moveGain(s, m)).sort((a, b) => b - a)
  return gains[0] + (M.movesRemaining(s) > 1 && gains[1] > 0 ? gains[1] * 0.7 : 0)
}

// What the opponent (now to move) could win straight away.
function threat(s, me) {
  if (s.result || s.window || s.turn === me) return 0
  let best = 0
  for (const m of M.allLegalMoves(s)) if (m.capture) best = Math.max(best, moveGain(s, m))
  return best
}

function score(s, me) {
  const base = evaluate(s, me)
  if (s.result || s.window) return base
  return s.turn === me ? base + followUp(s, me) : base - 0.8 * threat(s, me)
}

// How much my piece on `sq` stands to be lost: its value if attacked and undefended.
function atRisk(s, board, sq, me) {
  const p = board[sq.row][sq.col]
  if (!p || p.c !== me || !M.isAttacked(s, board, sq.row, sq.col, M.opponent(me))) return 0
  const value = p.t === 'k' ? 0 : pieceValue(s, p)
  return M.isAttacked(s, board, sq.row, sq.col, me) ? Math.max(0, value - 3) * 0.8 : value
}

// Value the move search can't see: Armor saves a threatened piece; Freeze stops the only attacker.
function defensiveValue(s, spell, params, me) {
  if (spell === 'armor') return pieceOwnedBy(s, params.target, me) ? atRisk(s, s.board, params.target, me) : 0
  if (spell === 'freeze') {
    const without = s.board.map((row) => [...row])
    without[params.target.row][params.target.col] = null
    let saved = 0
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const sq = { row, col }
        const now = atRisk(s, s.board, sq, me)
        if (now > 0 && atRisk(s, without, sq, me) === 0) saved = Math.max(saved, now)
      }
    }
    return saved
  }
  return 0
}

const pieceOwnedBy = (s, sq, me) => M.pieceOn(s, sq)?.c === me

// Parameter sets worth trying for a spell (the rules engine rejects invalid ones).
function* candidates(s, spell) {
  const me = s.turn
  const squares = (kind, params = {}) => M.stepCandidates(s, kind, params)
  const promotionRows = (color) => {
    const last = M.homeRow(M.opponent(color))
    return s.effects[color].earlyPromotion ? [last, last - M.pawnDir(color)] : [last]
  }
  switch (spell) {
    case 'teleport':
      for (const from of squares('ownPiece')) {
        const mover = M.pieceOn(s, from)
        for (const to of squares('square')) {
          const target = M.pieceOn(s, to)
          const worthIt = target
            ? target.c !== me && (target.t === 'k' || pieceValue(s, target) > pieceValue(s, mover))
            : mover.t === 'p' && promotionRows(me).includes(to.row)
          if (worthIt) yield { from, to }
        }
      }
      return
    case 'mindControl':
      for (const target of squares('enemyPiece')) {
        for (const to of squares('adjacent', { target })) yield { target, to }
      }
      return
    case 'helloPawn': {
      const empty = squares('emptySquare')
      const promising = empty.filter((sq) => promotionRows(me).includes(sq.row))
      for (const sq of promising) yield { target: sq }
      for (let i = 0; i < 8 && empty.length; i++) yield { target: pick(empty) }
      return
    }
    case 'magicCastling': {
      const own = squares('ownPiece')
      for (let i = 0; i < own.length; i++) {
        for (let j = i + 1; j < own.length; j++) yield { from: own[i], to: own[j] }
      }
      return
    }
    case 'shapeshift':
      for (const target of squares('ownPiece')) {
        if (promotionRows(me).includes(target.row)) yield { target, into: 'p' }
      }
      return
    case 'landmine': {
      const king = M.findKing(s.board, M.opponent(me))
      const empty = squares('emptySquare')
      for (const sq of empty) {
        if (king && Math.abs(sq.row - king.row) <= 1 && Math.abs(sq.col - king.col) <= 1) yield { target: sq }
      }
      return
    }
    default: {
      const steps = SPELLS[spell].steps
      if (!steps.length) {
        yield {}
        return
      }
      const [step] = steps // the remaining spells have a single step
      for (const value of squares(step.kind)) yield { [step.param]: value }
    }
  }
}

async function decideSpell(s, level) {
  const config = level.spells
  const me = s.turn
  if (!config || Math.random() > config.chance) return null
  // With cards that are never used up, Turn Back Time every turn would stop the game moving on,
  // so the bot keeps it for saving its king.
  // Pay to Draw is there for players to practise with, so bots never cast it.
  const hand = [...new Set(s.hands[me])].filter(
    (id) => id !== 'payToDraw' && !(s.infinite?.[me] && id === 'turnBack')
  )
  if (!hand.length) return null

  if (!config.smart) {
    const spell = pick(hand)
    const options = M.castOptions(s, spell, 8)
    return options.length ? { spell, params: { ...pick(options), promotion: 'q' } } : null
  }

  const baseline = score(s, me)
  let best = null
  let tried = 0
  for (const spell of hand) {
    for (const params of candidates(s, spell)) {
      const full = { promotion: 'q', ...params }
      let next
      try {
        next = M.castSpell(s, spell, full)
      } catch (err) {
        if (err instanceof M.RuleError) continue
        throw err
      }
      const value = score(next, me) - baseline + defensiveValue(s, spell, params, me) + jitter(config.noise)
      if (!best || value > best.value) best = { spell, params: full, value }
      if (++tried % 20 === 0) await yieldToBrowser()
    }
  }
  if (best && best.value >= config.minGain) return best

  const setup = hand.filter((id) => SETUP_SPELLS.includes(id))
  if (setup.length && Math.random() < config.setup) {
    const spell = pick(setup)
    const options = [...candidates(s, spell)].filter((p) => M.canCastWith(s, spell, p))
    if (options.length) return { spell, params: { promotion: 'q', ...pick(options) } }
  }
  return null
}

async function chooseMove(s, level, engineMove) {
  const moves = M.allLegalMoves(s)
  if (!moves.length) return null
  const asAction = (m, promotion = 'q') => ({ type: 'move', from: m.from, to: m.to, promotion })
  const kingCapture = moves.find((m) => m.capture && M.pieceOn(s, m.to)?.t === 'k')
  if (kingCapture) return asAction(kingCapture)

  // Stockfish can't see mines, ghosts or wrapping, so it only gets ordinary moves to choose from.
  if (engineMove && M.isStandardPosition(s) && !s.turnInfo.offEdge) {
    const ordinary = moves.filter((m) => !m.ontoMine && !m.ontoGhost && !m.wrapped)
    if (ordinary.length) {
      try {
        const best = await engineMove(M.toFen(s), level, ordinary.map((m) => M.uciOf(m)))
        const match = best && ordinary.find((m) => M.sameSquare(m.from, best.from) && M.sameSquare(m.to, best.to))
        if (match) return asAction(match, best.promotion)
      } catch {
        // The engine failed; choose below instead.
      }
    }
  }

  const noise = Math.max(level.spells?.noise ?? 0.5, 0.15)
  let best = null
  for (const m of moves) {
    const value = moveGain(s, m) + jitter(noise)
    if (!best || value > best.value) best = { m, value }
  }
  return asAction(best.m)
}

// The bot's next action: { type: 'cast', spell, params } | { type: 'move', from, to, promotion }
// | { type: 'end' } | { type: 'accept' }. `engineMove(fen, level, searchmoves)` asks Stockfish.
export async function nextBotAction(s, level, engineMove) {
  if (s.window) {
    const me = s.window.player
    const rescues = [...new Set(s.hands[me])].flatMap((spell) =>
      M.castOptions(s, spell, 20).map((params) => ({ spell, params: { promotion: 'q', ...params } }))
    )
    // A stalemate is a fine result unless the bot is ahead.
    if (!rescues.length || (s.window.kind === 'stalemate' && material(s, me) < 2)) return { type: 'accept' }
    let best = null
    for (const r of rescues) {
      const value = score(M.castSpell(s, r.spell, r.params), me)
      if (!best || value > best.value) best = { ...r, value }
    }
    return { type: 'cast', spell: best.spell, params: best.params }
  }

  const ti = s.turnInfo
  if (ti.movesMade === 0 && ti.spellsCast.length === 0 && s.hands[s.turn].length) {
    const spell = await decideSpell(s, level)
    if (spell) return { type: 'cast', spell: spell.spell, params: spell.params }
  }
  if (M.movesRemaining(s) > 0) {
    const move = await chooseMove(s, level, engineMove)
    if (move) return move
  }
  return M.canEndTurn(s) ? { type: 'end' } : { type: 'accept' }
}
