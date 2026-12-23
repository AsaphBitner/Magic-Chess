// Rebuilds every position of a logged game by replaying its recorded actions through the engine.

import { acceptResult, castSpell, createGame, endTurn, playMove } from './engine.js'
import { SIDE, castSquares, describeCast } from './describe.js'
import { SPELLS } from './spells.js'

const allMoves = (s) => [...s.turns.flatMap((t) => t.moves), ...(s.turnInfo?.moves ?? [])]

// The steps of a game: the start, then one per action, each
//   { state, color, kind: 'start' | 'move' | 'cast' | 'end' | 'accept', text, squares, fullmove }.
// `complete` is false if the game can't be replayed (logged before replays existed, or an action
// no longer replays under the current rules); the steps then stop where replaying stopped.
export function replayGame(entry) {
  if (!entry?.hands || !entry?.actions) return { steps: [], complete: false }
  let state = createGame({ hands: entry.hands, infinite: entry.infinite })
  const steps = [{ state, color: null, kind: 'start', text: 'Starting position', squares: [], fullmove: 0 }]
  for (const action of entry.actions) {
    const before = state
    const color = before.window ? before.window.player : before.turn
    const fullmove = Math.floor(before.turns.length / 2) + 1
    try {
      if (action.type === 'move') {
        state = playMove(before, action.from, action.to, action.promotion)
        const san = allMoves(state).at(-1) ?? ''
        steps.push({ state, color, kind: 'move', text: san, squares: [action.from, action.to], fullmove })
      } else if (action.type === 'cast') {
        state = castSpell(before, action.spell, action.params)
        steps.push({
          state,
          color,
          kind: 'cast',
          text: describeCast(before, action.spell, action.params),
          spellName: SPELLS[action.spell]?.name,
          squares: castSquares(action.spell, action.params),
          fullmove,
        })
      } else if (action.type === 'end') {
        state = endTurn(before)
        steps.push({ state, color, kind: 'end', text: `${SIDE[color]} ended the turn`, squares: [], fullmove })
      } else if (action.type === 'accept') {
        state = acceptResult(before)
        steps.push({ state, color, kind: 'accept', text: `${SIDE[color]} accepted the result`, squares: [], fullmove })
      }
    } catch {
      return { steps, complete: false }
    }
  }
  return { steps, complete: true }
}
