import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// Every finished or abandoned game, oldest first. Each entry:
//   { id, startedAt, endedAt, players: { w, b }, result: { winner, reason }, moves: ['e4', ...] }
// A player is { type: 'guest' | 'bot' | 'user', name, country? }.
// Stored in this browser only until accounts and a server exist.
export const useGameLog = create(
  persist(
    (set) => ({
      games: [],
      addGame: (game) => set((s) => ({ games: [...s.games, game] })),
    }),
    { name: 'magic-chess-log', version: 1 }
  )
)
