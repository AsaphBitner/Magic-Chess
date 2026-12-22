import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  RuleError,
  acceptResult,
  cannotMate,
  castSpell,
  createGame,
  endTurn,
  playMove,
  spellStepOptions,
} from '../magic/engine'
import { SPELLS, dealRandomHand } from '../magic/spells'
import { castSquares, describeCast } from '../magic/describe'
import { useGameLog } from './useGameLog'
import { newClock, stopClock, timeLeft, updateClock } from '../clock'

// Human players are guests until accounts exist.
export const GUEST = { type: 'guest', name: 'Guest' }
export const SIDE_NAMES = { w: 'White', b: 'Black' }

const freshGame = (spellsEnabled) =>
  createGame({
    hands: spellsEnabled ? { w: dealRandomHand(), b: dealRandomHand() } : { w: [], b: [] },
  })

const newRound = (spellsEnabled, timeControl = 'unlimited') => ({
  game: freshGame(spellsEnabled),
  clock: newClock(timeControl), // see src/clock.js
  gameId: crypto.randomUUID(), // lets a bot tell whether its game is still the current one
  startedAt: null, // ISO time of the first action
  selected: null, // { row, col } of a piece picked for click-to-move
  targeting: null, // a spell being aimed: { spell, params, needsPromotion }
  notice: null, // a short message about the last spell cast
  castLog: [], // every spell cast this game, shown to both players: [{ color, spell, text, squares, turn, number }]
})

function logGame(state, game) {
  useGameLog.getState().addGame({
    id: crypto.randomUUID(),
    startedAt: state.startedAt,
    endedAt: new Date().toISOString(),
    players: state.players,
    timeControl: state.clock?.control ?? 'unlimited',
    result: game.result,
    moves: game.turns.flatMap((t) => t.moves),
    turns: game.turns,
  })
}

export const useGameStore = create(
  persist(
    (set, get) => {
      // Runs an engine action. Returns { ok: true } or { ok: false, error, code }.
      const apply = (action, extra = {}) => {
        const state = get()
        const now = Date.now()
        // Too late: the player's time ran out before they acted.
        const running = state.clock.running
        if (running && timeLeft(state.clock, running, now) <= 0) {
          get().flag(running)
          return { ok: false, error: 'Time is up.' }
        }
        let game
        try {
          game = action(state.game)
        } catch (err) {
          if (err instanceof RuleError) return { ok: false, error: err.message, code: err.code }
          throw err
        }
        const startedAt = state.startedAt ?? new Date().toISOString()
        if (game.result && !state.game.result) logGame({ ...state, startedAt }, game)
        const clock = updateClock(state.clock, state.game, game, now)
        set({ game, clock, startedAt, selected: null, ...extra })
        return { ok: true }
      }

      return {
        ...newRound(true),
        spellsEnabled: true,
        // View preference, kept across games
        flipped: false,
        toggleFlip: () => set((s) => ({ flipped: !s.flipped })),
        // Who is playing each side — kept when the same game is restarted
        players: { w: GUEST, b: GUEST },

        // `color`'s time ran out: they lose, unless the other side couldn't ever checkmate.
        flag: (color) => {
          const state = get()
          if (state.game.result || state.clock.running !== color) return
          if (timeLeft(state.clock, color) > 0) return
          const winner = color === 'w' ? 'b' : 'w'
          const result = cannotMate(state.game.board, winner)
            ? { winner: null, reason: 'timeout vs insufficient material' }
            : { winner, reason: 'timeout' }
          const game = { ...state.game, result, window: null }
          const clock = stopClock(state.clock)
          clock.remaining[color] = 0
          logGame({ ...state, startedAt: state.startedAt ?? new Date().toISOString() }, game)
          set({ game, clock, selected: null, targeting: null })
        },

        selectSquare: (row, col) => set({ selected: { row, col } }),
        clearSelection: () => set({ selected: null }),

        movePiece: (from, to, promotion = 'q') =>
          apply((g) => playMove(g, from, to, promotion), { notice: null }).ok,

        endTurn: () => apply((g) => endTurn(g), { notice: null }),
        acceptResult: () => apply((g) => acceptResult(g)),

        // Casts at once. Returns the apply() outcome so callers can ask for a promotion choice.
        castSpell: (spell, params = {}) => {
          const before = get().game
          const caster = before.window ? before.window.player : before.turn
          const text = describeCast(before, spell, params)
          const entry = {
            color: caster,
            spell,
            text,
            squares: castSquares(spell, params),
            turn: before.turns.length, // which turn it was cast in, for highlighting
            number: Math.floor(before.turns.length / 2) + 1,
          }
          return apply((g) => castSpell(g, spell, params), {
            targeting: null,
            notice: `${SIDE_NAMES[caster]} cast ${text}.`,
            castLog: [...get().castLog, entry],
          })
        },

        // Aiming a spell: pick each target in turn, then it is cast.
        startTargeting: (spell) => {
          if (SPELLS[spell].steps.length === 0) return get().castWithTargets(spell, {})
          set({ targeting: { spell, params: {}, needsPromotion: false }, selected: null })
          return { ok: true }
        },
        chooseTarget: (value) => {
          const { targeting, game } = get()
          if (!targeting) return
          const next = spellStepOptions(game, targeting.spell, targeting.params)
          if (!next) return
          const params = { ...targeting.params, [next.step.param]: value }
          if (spellStepOptions(game, targeting.spell, params)) {
            set({ targeting: { ...targeting, params } })
            return
          }
          get().castWithTargets(targeting.spell, params)
        },
        choosePromotion: (promotion) => {
          const { targeting } = get()
          if (targeting) get().castWithTargets(targeting.spell, { ...targeting.params, promotion })
        },
        castWithTargets: (spell, params) => {
          const outcome = get().castSpell(spell, params)
          if (!outcome.ok && outcome.code === 'promotion') {
            set({ targeting: { spell, params, needsPromotion: true } })
          } else if (!outcome.ok) {
            set({ targeting: null, notice: outcome.error })
          }
          return outcome
        },
        cancelTargeting: () => set({ targeting: null }),

        // Starts over with the same players.
        resetGame: () => {
          const state = get()
          if (state.startedAt && !state.game.result) {
            logGame(state, { ...state.game, result: { winner: null, reason: 'abandoned' } })
          }
          set(newRound(state.spellsEnabled, state.clock.control))
        },

        // Starts a game with new players. A lone human playing Black sees the board from Black's side.
        newGame: (players, { spells = true, timeControl = 'unlimited' } = {}) => {
          set({ spellsEnabled: spells })
          get().resetGame()
          set({ clock: newClock(timeControl) })
          const humans = ['w', 'b'].filter((c) => players[c].type !== 'bot')
          set({ players, flipped: humans.length === 1 ? humans[0] === 'b' : get().flipped })
        },
      }
    },
    {
      name: 'magic-chess',
      version: 3,
      // Saves from before spells existed can't be continued — start fresh, keep the view and players.
      migrate: (saved) => ({
        ...newRound(true),
        spellsEnabled: true,
        flipped: saved?.flipped ?? false,
        players: saved?.players ?? { w: GUEST, b: GUEST },
      }),
      // Don't restore a half-finished click-move or spell after a refresh
      partialize: ({ selected: _s, targeting: _t, ...rest }) => rest,
    }
  )
)
