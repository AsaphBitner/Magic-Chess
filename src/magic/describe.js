// Plain-language descriptions of spells cast and of everything currently in play, so both
// players can see exactly what is affecting the game.

import { movesRemaining, squareName } from './engine.js'
import { SPELLS } from './spells.js'

export const PIECE_NAMES = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' }
export const SIDE = { w: 'White', b: 'Black' }

const sqName = squareName

// Where the piece with this id stands, or null.
export function findPiece(s, id) {
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const p = s.board[row][col]
      if (p?.id === id) return { piece: p, sq: { row, col } }
    }
  }
  return null
}

const pieceAt = (s, sq) => {
  const p = s.board[sq.row]?.[sq.col]
  return p ? `${SIDE[p.c]} ${PIECE_NAMES[p.t]} on ${sqName(sq)}` : sqName(sq)
}

const lostPiece = (s, id) => {
  for (const color of ['w', 'b']) {
    const entry = s.graveyard[color].find((g) => g.piece.id === id)
    if (entry) return `${SIDE[color]} ${PIECE_NAMES[entry.piece.t]}`
  }
  return 'a lost piece'
}

// "Teleport: White knight on e4 → d6", described from the position before the spell.
export function describeCast(before, spell, params = {}) {
  if (spell === 'magicCastling' && params.from && params.to) {
    return `${SPELLS[spell].name}: ${pieceAt(before, params.from)} ⇄ ${pieceAt(before, params.to)}`
  }
  const parts = []
  for (const step of SPELLS[spell].steps) {
    const value = params[step.param]
    if (value == null) continue
    if (step.kind === 'grave') parts.push(lostPiece(before, value))
    else if (step.kind === 'shapeType') parts.push(`into a ${PIECE_NAMES[value]}`)
    else if (parts.length) parts.push(sqName(value)) // a destination
    else parts.push(pieceAt(before, value))
  }
  return parts.length ? `${SPELLS[spell].name}: ${parts.join(' → ')}` : SPELLS[spell].name
}

// The squares a cast involved, for highlighting on the board.
export function castSquares(spell, params = {}) {
  return SPELLS[spell].steps
    .filter((step) => !['grave', 'shapeType'].includes(step.kind) && params[step.param])
    .map((step) => params[step.param])
}

const LASTING = {
  backwardTaking: 'pawns can capture backward',
  queenKnight: 'queens also move like knights',
  earlyPromotion: 'pawns promote one rank early',
  backwardWalking: 'pawns can step backward',
}

// Everything currently affecting the game: [{ kind, text, squares? }].
export function activeConditions(s) {
  const out = []
  for (const color of ['w', 'b']) {
    for (const [key, text] of Object.entries(LASTING)) {
      if (s.effects[color][key]) out.push({ kind: 'lasting', text: `${SIDE[color]}'s ${text} (rest of the game)` })
    }
  }
  for (const e of s.temp) {
    if (e.kind === 'block') {
      out.push({ kind: 'block', text: `${SIDE[e.target]} can't cast spells until the end of ${SIDE[e.target]}'s turn` })
      continue
    }
    const found = findPiece(s, e.pieceId)
    if (!found) continue
    const name = pieceAt(s, found.sq)
    if (e.kind === 'freeze') {
      out.push({ kind: 'freeze', squares: [found.sq], text: `${name} is frozen until the end of ${SIDE[e.owner]}'s turn` })
    } else if (e.kind === 'armor') {
      out.push({
        kind: 'armor',
        squares: [found.sq],
        text: `${name} is armored by ${SIDE[e.caster]} until ${SIDE[e.caster]}'s next turn`,
      })
    }
  }
  for (const color of ['w', 'b']) {
    const mines = s.mines.filter((m) => m.owner === color)
    if (mines.length) {
      out.push({
        kind: 'mine',
        squares: mines,
        text: `${SIDE[color]}'s mine${mines.length > 1 ? 's' : ''} on ${mines.map(sqName).join(', ')}`,
      })
    }
  }
  const ti = s.turnInfo
  if (ti && !s.result) {
    for (const id of ti.ghosts) {
      const found = findPiece(s, id)
      if (found) out.push({ kind: 'ghost', squares: [found.sq], text: `${pieceAt(s, found.sq)} is a ghost this turn` })
    }
    if (ti.offEdge) out.push({ kind: 'turn', text: `${SIDE[s.turn]}'s next move can go off one edge of the board and come back on the other` })
    if (ti.twoCount > 0) {
      const left = movesRemaining(s)
      out.push({ kind: 'turn', text: `Two in a row: ${SIDE[s.turn]} has ${left} move${left === 1 ? '' : 's'} left this turn` })
    }
  }
  return out
}
