import { useEffect, useState } from 'react'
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

    const engineMove = async (fen, lvl, searchmoves) => {
      try {
        return await bestMove(fen, lvl, searchmoves)
      } catch (err) {
        setError(`${err.message} The bot is choosing moves by itself.`)
        throw err
      }
    }

    const run = async () => {
      await new Promise((resolve) => setTimeout(resolve, BOT_PAUSE_MS))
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
