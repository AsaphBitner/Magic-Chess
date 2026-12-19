# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Magic Chess is chess with one-use spell cards. **Standard chess is fully implemented; no spells exist in the code yet.** They are only designed, in the documents below. It is a client-only React 19 + Vite + Zustand app in plain JavaScript (no TypeScript), with two players sharing one screen.

## Commands

```
npm install
npm run dev       # dev server
npm run build     # production build to dist/ (gitignored)
npm run preview   # serve the production build
npm run lint      # oxlint
```

There is no test framework or test script. `src/chess/rules.js` has no imports, so it can be exercised directly from Node.

## Spell design documents

- `SPELLS.md`: the original spell list and general rules.
- `RULINGS.md`: decisions made while reviewing that list. **Where the two disagree, RULINGS.md wins.** It also renames some spells (e.g. "Stop Offensive Spells" became "Block Opponent Spells") and tracks undecided points under "Open" headings.

Read the spell's entry in both files, plus "General rules" and "Spell interactions" in RULINGS.md, before implementing it. So far only Teleport's interactions with other spells have been reviewed.

## Architecture

Three layers, each depending only on the ones before it:

1. **`src/chess/rules.js`**: pure rules engine with no React or store access. Functions take a *position* (`{ board, turn, castling, enPassant, halfmoveClock }`) and return new values without mutating it. The comment at the top of the file defines the position and move formats.
2. **`src/store/useGameStore.js`**: the Zustand store. It holds the position fields at its top level, so the whole state can be passed to the engine as a position, alongside history, captured pieces, repetition counts and `result`. `movePiece` is the only way a move gets played: it checks legality, applies the move, then computes the result.
3. **`src/components/`**: the UI. `Chessboard.jsx` handles both click-to-move and drag, and holds promotions in local state until a piece is picked, calling `movePiece` only then.

### Conventions

- Pieces are two-character strings such as `'wp'` and `'bk'`; empty squares are `null`.
- Squares are `{ row, col }`, with row 0 = rank 8 and col 0 = file a. White moves toward lower rows. Flipping the board affects rendering only, never coordinates.
- `captured.w` lists pieces captured *by* White, not White's lost pieces.

### Things to watch

- **Moves and attacks are computed separately.** `pseudoMoves` generates moves, while `isAttacked` independently detects attacks for check, castling and king safety. A change to how a piece captures must be made in both.
- **Pieces have no identity or history.** A pawn's double step depends only on it being on its start row, and nothing records a piece's origin or last square. Several rulings need that information (e.g. no double step for summoned pawns, Resurrection squares).
- **State is persisted** to localStorage under `magic-chess`. When changing the shape of the stored state, bump `version` in the store; `migrate` then starts a fresh game and keeps only `flipped`.
- **Pointer handlers in `Chessboard.jsx` are registered once on `window`**, in an effect with no dependencies. They must read current state through `useGameStore.getState()` and refs, not through values captured from render.
- **`GameOverDialog.jsx` shows "By checkmate" for every win**, ignoring `result.reason`, so new ways of winning (e.g. king capture) need a change there.
