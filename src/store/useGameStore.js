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
import { today, useAccounts } from './useAccounts'
import { REWARDS, settleGame } from '../rewards'
import { formatCurrency } from '../currency'
import { buildDeck } from '../decks'
import { isTimed, newClock, stopClock, timeLeft, updateClock } from '../clock'

// Human players are guests until accounts exist.
export const GUEST = { type: 'guest', name: 'Guest' }
export const SIDE_NAMES = { w: 'White', b: 'Black' }

// In a timed game, each player must make their first move within this time of their first turn
// starting, or the game is aborted. An aborted game counts for neither player.
export const FIRST_MOVE_LIMIT = 60_000
// Either player may abort, with no penalty, until a third move is made.
export const ABORT_MOVE_LIMIT = 2

export const movesMade = (game) =>
  game.turns.reduce((n, t) => n + t.moves.length, 0) + (game.turnInfo?.moves.length ?? 0)
export const canAbort = (game) => !game.result && movesMade(game) <= ABORT_MOVE_LIMIT
// The player to move, if this is their first turn and they haven't moved yet; otherwise null.
export const awaitingFirstMove = (game) =>
  !game.result &&
  !game.window &&
  !game.turnInfo?.moves.length &&
  !game.turns.some((t) => t.color === game.turn && t.moves.length)
    ? game.turn
    : null
// Whether the first-move time limit applies right now (timed games only).
export const firstMoveDeadline = (state) =>
  isTimed(state.clock) && awaitingFirstMove(state.game) && state.game.turns.length < 2
    ? (state.turnStartedAt ?? state.createdAt) + FIRST_MOVE_LIMIT
    : null
const abortedResult = (how, by) => ({ winner: null, reason: 'aborted', how, by })

// Three random cards each, or none without spells: [{ spell, source }].
const randomSources = (spellsEnabled) => ({
  w: spellsEnabled ? dealRandomHand().map((spell) => ({ spell, source: 'random' })) : [],
  b: spellsEnabled ? dealRandomHand().map((spell) => ({ spell, source: 'random' })) : [],
})

const newRound = (
  spellsEnabled,
  timeControl = 'unlimited',
  handSources = randomSources(spellsEnabled),
  infinite = {},
  paidDraw = {}
) => {
  const game = createGame({
    hands: { w: handSources.w.map((c) => c.spell), b: handSources.b.map((c) => c.spell) },
    infinite,
    paidDraw,
  })
  return {
    game,
    handSources, // where each dealt card came from: [{ spell, source: 'inventory' | 'random' }]
    settlement: null, // what each account kept and earned when the game ended (see src/rewards.js)
    clock: newClock(timeControl), // see src/clock.js
    gameId: crypto.randomUUID(), // lets a bot tell whether its game is still the current one
    createdAt: Date.now(), // when the game was set up
    turnStartedAt: Date.now(), // when the current turn began, for the first-move time limit
    startedAt: null, // ISO time of the first action
    startHands: game.hands, // the cards dealt, so the game can be replayed from `actions`
    actions: [], // every action taken, in order: { type: 'move' | 'cast' | 'end' | 'accept', ... }
    selected: null, // { row, col } of a piece picked for click-to-move
    targeting: null, // a spell being aimed: { spell, params, needsPromotion }
    notice: null, // a short message about the last spell cast
    castLog: [], // every spell cast this game, shown to both players: [{ color, spell, text, squares, turn, number }]
  }
}

const hasBot = (players) => players.w.type === 'bot' || players.b.type === 'bot'

// Who may cast Pay to Draw: { w, b }, each true or the reason not. It's free against the computer;
// against a person both players need accounts, and the payer needs the ChessBucks and mustn't
// have paid for a draw yet today.
function paidDrawRights(players) {
  if (hasBot(players)) return {}
  const accounts = useAccounts.getState()
  const rights = {}
  for (const color of ['w', 'b']) {
    const mine = players[color].accountId && accounts.byId(players[color].accountId)
    const theirs = players[color === 'w' ? 'b' : 'w'].accountId
    if (!mine) rights[color] = 'Pay to Draw needs an account: guests have no ChessBucks to pay with.'
    else if (!theirs || !accounts.byId(theirs)) rights[color] = 'Pay to Draw can only be used against a player with an account.'
    else if (mine.chessbucks < REWARDS.paidDraw) rights[color] = `You need ${formatCurrency(REWARDS.paidDraw)} to pay for a draw.`
    else if (mine.lastPaidDraw === today()) rights[color] = "You've already paid for a draw today."
    else rights[color] = true
  }
  return rights
}

// Gives each account in a game against another person what it keeps and earns (src/rewards.js).
// Returns { w, b }, each null for a guest or { ...settlement, accountId, chosen: null }.
function settleRewards(state, game) {
  if (!state.handSources || hasBot(state.players)) return null
  const accounts = useAccounts.getState()
  const settled = settleGame(game.result, state.handSources, game.hands)
  const out = { w: null, b: null }
  for (const color of ['w', 'b']) {
    const id = state.players[color].accountId
    if (!id || !accounts.byId(id)) continue
    const s = settled[color]
    accounts.addCards(id, s.keep)
    const against = state.players[color === 'w' ? 'b' : 'w'].name
    const paid = game.result.reason === 'paid draw'
    const why = paid
      ? game.result.by === color
        ? `paid for a draw against ${against}`
        : `draw paid for by ${against}`
      : `${s.outcome} against ${against}`
    accounts.addChessbucks(id, s.chessbucks, why)
    if (paid && game.result.by === color) accounts.markPaidDraw(id)
    out[color] = { ...s, accountId: id, chosen: s.chooseOne.length ? null : 'none' }
  }
  return out
}

function logGame(state, game) {
  useGameLog.getState().addGame({
    id: crypto.randomUUID(),
    startedAt: state.startedAt ?? new Date(state.createdAt ?? Date.now()).toISOString(),
    endedAt: new Date().toISOString(),
    players: state.players,
    timeControl: state.clock?.control ?? 'unlimited',
    result: game.result,
    aborted: game.result?.reason === 'aborted', // no result for either player
    moves: game.turns.flatMap((t) => t.moves),
    turns: game.turns,
    hands: state.startHands,
    infinite: game.infinite,
    actions: state.actions ?? [],
    castLog: state.castLog ?? [],
  })
}

export const useGameStore = create(
  persist(
    (set, get) => {
      // Runs an engine action, recorded as `record` for replays. Returns { ok: true } or
      // { ok: false, error, code }.
      const apply = (record, action, extra = {}) => {
        if (get().abortIfIdle()) return { ok: false, error: 'The game was aborted.' }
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
        const clock = updateClock(state.clock, state.game, game, now)
        const turnStartedAt = game.turn !== state.game.turn ? now : state.turnStartedAt
        set({ game, clock, startedAt, turnStartedAt, actions: [...(state.actions ?? []), record], selected: null, ...extra })
        if (game.result && !state.game.result) finishGame(game)
        return { ok: true }
      }

      // A game has just ended with `game.result`: log it (if anything happened) and settle rewards.
      const finishGame = (game, { log = true } = {}) => {
        const state = get()
        if (log) logGame(state, game)
        set({ settlement: settleRewards(state, game) })
      }

      // Ends the current game before another starts: it is aborted if it still could be, and
      // abandoned after that. Inventory cards it was dealt are returned either way.
      const leaveGame = () => {
        const state = get()
        if (state.game.result) return
        const result = canAbort(state.game) ? abortedResult('left') : { winner: null, reason: 'abandoned' }
        finishGame({ ...state.game, result }, { log: !!state.startedAt })
      }

      // Starts a game. `picks`: { w, b } spell ids each account chose from its inventory (up to
      // three; random cards fill the rest), for games between people only. `decks`: { w, b } deck
      // setups (src/decks.js), for practice games against the computer only.
      const startRound = (players, spellsEnabled, timeControl, picks = {}, decks = null) => {
        let handSources = randomSources(spellsEnabled)
        let infinite = {}
        if (decks && hasBot(players)) {
          const built = { w: buildDeck(decks.w), b: buildDeck(decks.b) }
          handSources = {
            w: built.w.cards.map((spell) => ({ spell, source: 'deck' })),
            b: built.b.cards.map((spell) => ({ spell, source: 'deck' })),
          }
          infinite = { w: built.w.infinite, b: built.b.infinite }
        } else if (spellsEnabled && !hasBot(players)) {
          const accounts = useAccounts.getState()
          for (const color of ['w', 'b']) {
            const id = players[color].accountId
            const chosen = (picks[color] ?? []).slice(0, 3)
            if (!id || !chosen.length || !accounts.takeCards(id, chosen)) continue
            handSources[color] = [
              ...chosen.map((spell) => ({ spell, source: 'inventory' })),
              ...dealRandomHand(3 - chosen.length).map((spell) => ({ spell, source: 'random' })),
            ]
          }
        }
        set({
          ...newRound(spellsEnabled, timeControl, handSources, infinite, paidDrawRights(players)),
          players,
          spellsEnabled,
          decks: decks && hasBot(players) ? decks : null,
        })
      }

      return {
        ...newRound(true),
        spellsEnabled: true,
        // View preference, kept across games
        flipped: false,
        toggleFlip: () => set((s) => ({ flipped: !s.flipped })),
        // Who is playing each side — kept when the same game is restarted
        players: { w: GUEST, b: GUEST },
        decks: null, // the deck setups of the current game against the computer, kept for Reset board
        // The New game window's last deck choices for computer games: { player, bot, botSame }
        deckSetup: null,
        setDeckSetup: (deckSetup) => set({ deckSetup }),

        // Ends the game with no result for either player. `how`: 'idle' (no first move in time),
        // 'player' (`by` pressed Abort) or 'left' (a new game was started instead).
        abort: (how, by = null, now = Date.now()) => {
          const state = get()
          if (state.game.result) return
          const game = { ...state.game, result: abortedResult(how, by), window: null }
          set({ game, clock: stopClock(state.clock, now), selected: null, targeting: null })
          finishGame(game)
        },

        // `color` gives up: the other side wins.
        resign: (color) => {
          const state = get()
          if (state.game.result) return
          const game = { ...state.game, result: { winner: color === 'w' ? 'b' : 'w', reason: 'resignation' }, window: null }
          set({ game, clock: stopClock(state.clock), selected: null, targeting: null })
          finishGame(game)
        },

        // After a loss or a draw, an account may keep one unused random card (or none: null).
        keepRandomCard: (color, spell) => {
          const settlement = get().settlement
          const mine = settlement?.[color]
          if (!mine || mine.chosen !== null) return
          if (spell && !mine.chooseOne.includes(spell)) return
          if (spell) useAccounts.getState().addCards(mine.accountId, [spell])
          set({ settlement: { ...settlement, [color]: { ...mine, chosen: spell ?? 'none' } } })
        },

        // A player who may still abort (until a third move is made) chooses to.
        abortGame: (by) => {
          if (canAbort(get().game)) get().abort('player', by)
        },

        // Aborts the game if the player to move has had a minute without making their first move.
        // Returns whether the game is (now) aborted.
        abortIfIdle: (now = Date.now()) => {
          const state = get()
          if (state.game.result?.reason === 'aborted') return true
          const deadline = firstMoveDeadline(state)
          if (deadline === null || now < deadline) return false
          get().abort('idle', state.game.turn, now)
          return true
        },

        // `color`'s time ran out: they lose, unless the other side couldn't ever checkmate.
        // Running out before your first move aborts the game instead.
        flag: (color) => {
          const state = get()
          if (state.game.result || state.clock.running !== color) return
          if (timeLeft(state.clock, color) > 0) return
          if (firstMoveDeadline(state) !== null) {
            get().abort('idle', color)
            return
          }
          const winner = color === 'w' ? 'b' : 'w'
          const result = cannotMate(state.game.board, winner)
            ? { winner: null, reason: 'timeout vs insufficient material' }
            : { winner, reason: 'timeout' }
          const game = { ...state.game, result, window: null }
          const clock = stopClock(state.clock)
          clock.remaining[color] = 0
          set({ game, clock, selected: null, targeting: null })
          finishGame(game)
        },

        selectSquare: (row, col) => set({ selected: { row, col } }),
        clearSelection: () => set({ selected: null }),

        movePiece: (from, to, promotion = 'q') =>
          apply({ type: 'move', from, to, promotion }, (g) => playMove(g, from, to, promotion), { notice: null }).ok,

        endTurn: () => apply({ type: 'end' }, (g) => endTurn(g), { notice: null }),
        acceptResult: () => apply({ type: 'accept' }, (g) => acceptResult(g)),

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
          return apply({ type: 'cast', spell, params }, (g) => castSpell(g, spell, params), {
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

        // Starts over with the same players and random cards.
        resetGame: () => {
          leaveGame()
          const state = get()
          startRound(state.players, state.spellsEnabled, state.clock.control, {}, state.decks)
        },

        // Starts a game with new players. A lone human playing Black sees the board from Black's side.
        newGame: (players, { spells = true, timeControl = 'unlimited', picks = {}, decks = null } = {}) => {
          leaveGame()
          startRound(players, spells, timeControl, picks, decks)
          const humans = ['w', 'b'].filter((c) => players[c].type !== 'bot')
          if (humans.length === 1) set({ flipped: humans[0] === 'b' })
        },
      }
    },
    {
      name: 'magic-chess',
      version: 5,
      // Older saves can't be continued (they lack what replays need) — start fresh, keep the view and players.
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
