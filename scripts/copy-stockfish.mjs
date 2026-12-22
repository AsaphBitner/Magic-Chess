// Copies the Stockfish engine from node_modules into public/stockfish/ so the site serves it.
// Runs automatically before `npm run dev` and `npm run build`. The copies are gitignored.
import { copyFileSync, mkdirSync } from 'node:fs'

const FROM = 'node_modules/stockfish/'
const TO = 'public/stockfish/'
const FILES = [
  ['bin/stockfish-19-lite-single.js', 'stockfish-19-lite-single.js'],
  ['bin/stockfish-19-lite-single.wasm', 'stockfish-19-lite-single.wasm'],
  // Stockfish is GPL-3.0: its licence travels with it.
  ['Copying.txt', 'COPYING.txt'],
]

mkdirSync(TO, { recursive: true })
for (const [src, dest] of FILES) copyFileSync(FROM + src, TO + dest)
