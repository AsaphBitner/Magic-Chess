import { useEffect, useState } from 'react'
import { isTimed, timeControlById, timeLeft } from '../clock'
import { allLegalMoves } from '../magic/engine'
import { useGameStore } from '../store/useGameStore'
import { levelById } from './levels'
import { nextBotAction } from './magicBot'
import { bestMove } from './stockfish'

// A pause before each bot action, so people can follow what it does.
const BOT_PAUSE_MS = 600

function applyAction(store, action) {
  switch (action.type) {
    case 'cast':
      return store.castSpell(action.spell, action.params).ok
    case 'move':
      return store.movePiece(action.from, action.to, action.promotion)
    case 'end':
      return store.endTurn().ok
    case 'accept':
      return store.acceptResult().ok
    default:
      return false
  }
}

// Plays the bot's turns: whenever a bot is to act, it decides one action at a time. Returns an
// error message if Stockfish fails to load (the bot then chooses moves by itself).
export function useBotPlayer() {
  const game = useGameStore((s) => s.game)
  const players = useGameStore((s) => s.players)
  const gameId = useGameStore((s) => s.gameId)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (game.result) return
    const actor = game.window ? game.window.player : game.turn
    const player = players[actor]
    if (player.type !== 'bot') return
    let cancelled = false
    const level = levelById(player.level)

    // With a clock running, the bot spends a small share of its remaining time on each move.
    const clock = useGameStore.getState().clock
    const budget = isTimed(clock)
      ? timeLeft(clock, actor) / 40 + timeControlById(clock.control).increment * 800
      : null
    const pause = budget == null ? BOT_PAUSE_MS : Math.min(BOT_PAUSE_MS, budget / 4)

    const engineMove = async (fen, lvl, searchmoves) => {
      try {
        return await bestMove(fen, lvl, searchmoves, budget)
      } catch (err) {
        setError(`${err.message} The bot is choosing moves by itself.`)
        throw err
      }
    }

    const run = async () => {
      await new Promise((resolve) => setTimeout(resolve, pause))
      if (cancelled) return
      const action = await nextBotAction(game, level, engineMove)
      const store = useGameStore.getState()
      // Only act if this is still the position the bot was thinking about.
      if (cancelled || store.game !== game || store.gameId !== gameId) return
      if (applyAction(store, action)) return
      // Should never happen; keep the game moving rather than freeze.
      const fallback = allLegalMoves(game)[0]
      if (fallback && store.movePiece(fallback.from, fallback.to)) return
      if (!store.endTurn().ok) store.acceptResult()
    }
    run()
    return () => {
      cancelled = true
    }
  }, [game, players, gameId])

  return error
}
