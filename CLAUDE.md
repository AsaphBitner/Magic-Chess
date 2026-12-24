# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Magic Chess is chess with one-use spell cards. Standard chess and all 21 spells are implemented, following the rulings in the documents below. Each player gets three cards per game (the New game window can turn spells off); random cards are weighted by power (`POWER_ODDS` in `src/magic/spells.js`). Games against the computer are practice: each side's deck is set up in the New game window (`src/decks.js`: 0–50 cards, any picked by hand and the rest random, one to five full decks, or an infinite deck whose cards are never used up, which the engine tracks in `infinite`). It is a client-only React 19 + Vite + Zustand app in plain JavaScript (no TypeScript): two players share one screen, or one plays a bot.

## Commands

```
npm install
npm run dev       # dev server (first copies the Stockfish engine into public/stockfish/)
npm run build     # production build to dist/ (gitignored); also copies the engine
npm run preview   # serve the production build
npm run lint      # oxlint
```

There is no test framework or test script. `src/magic/` and `src/bot/magicBot.js` import nothing but each other (with `.js` extensions), so they can be exercised directly from Node, e.g. by playing bot-vs-bot games through `nextBotAction` with no Stockfish (`engineMove` = `null`).

## Spell design documents

- `SPELLS.md`: the original spell list and general rules.
- `RULINGS.md`: decisions made while reviewing that list. **Where the two disagree, RULINGS.md wins.** It also renames some spells (e.g. "Stop Offensive Spells" became "Block Opponent Spells") and tracks undecided points under "Open" headings.

Read the spell's entry in both files, plus "General rules" and "Spell interactions" in RULINGS.md, before implementing it. Every spell has now been reviewed against the others.

## Architecture

Three layers, each depending only on the ones before it:

1. **`src/magic/`**: the pure rules engine, with no React or store access. `spells.js` is the spell catalog (name, power, summary, and the targeting `steps` the UI walks through). `engine.js` holds the whole game as one plain, serializable state object, defined in the comment at its top. Its actions (`playMove`, `castSpell`, `endTurn`, `acceptResult`) return a new state or throw `RuleError`. A turn can hold several spells and moves, so it only ends when `endTurn` is called or the engine ends it itself (`canEndTurn` and `movesRemaining` say where a turn stands). A game-ending result that a spell could still undo opens a `window` for that player instead of setting `result`.
2. **`src/store/useGameStore.js`**: the Zustand store. It holds the engine state as `game`, plus UI state (`selected`, `targeting` while a spell is being aimed, `notice`), and `players` (`{ w, b }`, each `{ type: 'guest' | 'bot' | 'user', name, country? }`), which survives new games. Every change to the game goes through its actions, which call the engine. It also holds the chess `clock`, whose time controls and logic are in `src/clock.js`. The clock belongs to a whole turn, and the bonus is added when the turn ends. White's clock starts with the game, pauses during result windows, and is updated in the store's `apply` after every action; running out of time goes through `flag`. An aborted game (reason `aborted`, with `how` and `by`) counts for neither player but is still logged. Either player may abort until a third move is made (`canAbort`; starting another game then also aborts), and in timed games each player must make a first move within a minute of their first turn starting (`firstMoveDeadline`, enforced by `abortIfIdle`). The store also records every action in `actions`, with the hands dealt in `startHands`, so finished games can be replayed.
   **`src/store/useGameLog.js`** keeps every finished, abandoned or aborted game (players, result, moves, and the hands and actions needed to replay it) in localStorage under `magic-chess-log`. `src/magic/replay.js` rebuilds each position from those actions for the Past games screen (`PastGames.jsx`, drawn with the read-only `BoardView.jsx`). There are no accounts or server yet; Supabase is the planned backend. Its database setup is already written in `supabase/migrations/`: player profiles, and ChessBucks, the in-game currency (no real money), with a starting balance of 1,000. Players can never change their own balance; only database functions can, and each change is recorded in `chessbucks_transactions`. The currency's display name lives only in `src/currency.js`, because it may change. `supabase/migrations/` also holds spell card inventories and the server-only functions that take a player's picked cards into a game and settle what they keep and earn afterwards. Until sign-in exists, **`src/store/useAccounts.js` keeps temporary test accounts in this browser** (localStorage `magic-chess-test-accounts`), shown by `TestAccounts.jsx` and `AccountPage.jsx`. In games between people, an account may pick up to three cards from its inventory in the New game window, and random cards fill the rest; the store keeps where each card came from in `handSources`. **`src/rewards.js`** holds the rules and amounts for what each player keeps and earns when such a game ends (none for games against bots), and the store applies them in `settleRewards`, keeping the outcome in `settlement` for the game-over window.
   **`src/bot/`** plays computer opponents. `stockfish.js` drives Stockfish 19 (lite, single-threaded; GPL-3.0) in a Web Worker over UCI. `levels.js` defines the difficulty levels, including how each uses spells. `magicBot.js` decides one action at a time: it judges spells by trying them in the engine and scoring the result, and takes moves from Stockfish (restricted with `searchmoves` to moves Magic Chess allows) only when `isStandardPosition` says Stockfish can read the position, otherwise choosing by material. `useBotPlayer.js` runs it whenever a bot is to act and applies the action through the store, so our rules stay in charge. The engine files are copied from `node_modules` by `scripts/copy-stockfish.mjs` and are gitignored. The GPL credit and source links in the page footer must stay.
3. **`src/components/`**: the UI. `Chessboard.jsx` handles click-to-move, drag and spell targeting, and holds promotions in local state until a piece is picked. `SpellPanel.jsx` shows the hands (a bot's cards face down), `TurnControls.jsx` the aiming bar, End turn and the 30-second windows, and `MoveList.jsx` the moves (spells aren't written down).

### Conventions

- Pieces are objects with a stable `id`, color `c`, type `t`, and the history some rulings need (`originalType`, `origin`, `moved`, `back`); empty squares are `null`.
- Squares are `{ row, col }`, with row 0 = rank 8 and col 0 = file a. White moves toward lower rows. Flipping the board affects rendering only, never coordinates.
- Flags come from the `flag-icons` package (`fi fi-<iso code>` classes); `vite.config.js` keeps its images out of the stylesheet.
- `graveyard.w` lists White's *lost* pieces (for Resurrection).

### Things to watch

- **Moves and attacks are computed separately.** `pseudoMoves` generates moves, while `isAttacked` independently detects attacks for check, castling and king safety. A change to how a piece captures (e.g. a new spell effect) must be made in both.
- **Stockfish only knows standard chess.** Never give it a position `isStandardPosition` rejects, and keep filtering its candidate moves.
- **State is persisted** to localStorage under `magic-chess`. When changing the shape of the stored state, bump `version` in the store; `migrate` then starts a fresh game and keeps only `flipped` and `players`.
- **Pointer handlers in `Chessboard.jsx` are registered once on `window`**, in an effect with no dependencies. They must read current state through `useGameStore.getState()` and refs, not through values captured from render.
- **New result reasons** need a text in the `REASONS` map in `GameOverDialog.jsx`.
