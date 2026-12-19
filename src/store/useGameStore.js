import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { gameResult, legalMoves, makeMove, positionKey } from '../chess/rules'

// Pieces are stored as short codes: color ('w' | 'b') + type (p, n, b, r, q, k)
const BACK_RANK = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r']

export function createInitialBoard() {
  const board = Array.from({ length: 8 }, () => Array(8).fill(null))
  for (let col = 0; col < 8; col++) {
    board[0][col] = 'b' + BACK_RANK[col]
    board[1][col] = 'bp'
    board[6][col] = 'wp'
    board[7][col] = 'w' + BACK_RANK[col]
  }
  return board
}

const initialState = () => {
  const position = {
    board: createInitialBoard(),
    turn: 'w',
    castling: { wK: true, wQ: true, bK: true, bQ: true },
    enPassant: null, // { row, col } or null
    halfmoveClock: 0,
  }
  return {
    ...position,
    positionCounts: { [positionKey(position)]: 1 }, // for threefold repetition
    selected: null, // { row, col } or null
    history: [], // [{ from, to, piece, captured, promotion }]
    captured: { w: [], b: [] }, // pieces captured BY each color
    result: null, // null while playing, else { winner: 'w' | 'b' | null, reason }
  }
}

export const useGameStore = create(
  persist(
    (set, get) => ({
      ...initialState(),

      // View preference — kept outside initialState so a new game doesn't unflip the board
      flipped: false,
      toggleFlip: () => set((s) => ({ flipped: !s.flipped })),

      selectSquare: (row, col) => set({ selected: { row, col } }),
      clearSelection: () => set({ selected: null }),

      // Plays from → to if it's legal. Returns whether the move was made.
      movePiece: (from, to, promotion = 'q') => {
        const state = get()
        if (state.result) return false
        const move = legalMoves(state, from).find(
          (m) => m.to.row === to.row && m.to.col === to.col
        )
        if (!move) return false

        const piece = state.board[from.row][from.col]
        const { position, captured } = makeMove(state, move, promotion)
        const key = positionKey(position)
        const positionCounts = {
          ...state.positionCounts,
          [key]: (state.positionCounts[key] || 0) + 1,
        }

        set({
          ...position,
          positionCounts,
          result: gameResult(position, positionCounts[key]),
          selected: null,
          history: [
            ...state.history,
            { from, to, piece, captured, promotion: move.promotion ? promotion : null },
          ],
          captured: captured
            ? { ...state.captured, [state.turn]: [...state.captured[state.turn], captured] }
            : state.captured,
        })
        return true
      },

      resetGame: () => set(initialState()),
    }),
    {
      name: 'magic-chess',
      version: 1,
      // Saves from before the rules engine lack its fields — start fresh, keep the view.
      migrate: (saved) => ({ ...initialState(), flipped: saved?.flipped ?? false }),
      // Don't restore a half-finished click-move after a refresh
      partialize: ({ selected: _selected, ...rest }) => rest,
    }
  )
)
